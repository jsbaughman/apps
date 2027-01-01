'use strict';
/**
 * tuning.js - the Tuning HUD layout's readings (hud/layouts/tuning.json, asked for Jan 1 2027): the highest boost, cylinder 1's
 * ignition timing and how far knock control pulls each cylinder's ignition, of a full-throttle run.
 *
 * A run starts once the throttle reaches WOT_PCT (99 %). Below it nothing more is recorded, the run's readings stay up for
 * HOLD_MS (30 s) and then go; back at 99 % within those 30 s it is still the same run (a lift to change gear). Kept: the
 * highest boost, the most each cylinder's knock reached, the last full-throttle timing of cylinder 1.
 *
 * Where it comes from (identifiers and factors: cauliflowermossgrape/idrive7-apps live_data, MIT; B58 / S58 engine units,
 * DME8FF). NOT YET CHECKED ON A CAR:
 *   throttle   the accelerator pedal: SOME/IP AcceleratorPedal.AngleAcceleratorPedal (0.025 % a step), and the engine unit's
 *              own pedal value (5814), read along with the rest. The higher of the two counts near full throttle, in case one
 *              of them stops a little short of 100 %.
 *   timing     4A49 .. 4A4F, each cylinder's ignition angle (0.1 degree)
 *   knock      no identifier gives a cylinder's knock retard; 554C is the MEAN of the cylinders' retards (0.375 degree). With
 *              the angles: a cylinder's retard = the mean angle + the mean retard - its own angle. True as far as the engine
 *              gives every cylinder the same base angle. Its sign differs between sources, so only its size is used.
 * The engine unit is only asked (read-only, 0x22) while the layout shows, the engine runs and the pedal is near the floor
 * (from ASK_PCT up), or while the car sends no pedal signal: all eight values in one request, one at a time if it refuses that.
 */
const WOT_PCT = 99, ASK_PCT = 90, HOLD_MS = 30000;
const ENGINE_FRESH_MS = 1000, PEDAL_QUIET_MS = 1000, PEDAL_LOST_MS = 10000;
const RETRY_MS = 2000;               // the engine unit gives no answer: asked this far apart
const ANGLES = [0x4A49, 0x4A4A, 0x4A4C, 0x4A4D, 0x4A4E, 0x4A4F], MEAN = 0x554C, PEDAL = 0x5814;
// identifier -> bytes, factor, the range a real value has
const IDS = { [MEAN]: [1, 0.375, -48, 48], [PEDAL]: [2, 0.01220703, -5, 110] };
ANGLES.forEach((d) => { IDS[d] = [2, 0.1, -60, 70]; });
const ALL = [PEDAL].concat(ANGLES, [MEAN]);
const PEDAL_IF = 'de.bmw.powertrain.AcceleratorPedal';
const isNum = (v) => typeof v === 'number' && isFinite(v);

/** A positive 0x22 reply's values: { did: number }, without the ones that are out of range. Stops at anything unknown. */
function parse(u) {
    const out = {};
    if (!u || u[0] !== 0x62) return out;
    for (let i = 1; i + 2 < u.length;) {
        const did = (u[i] << 8) | u[i + 1], s = IDS[did];
        if (!s || i + 2 + s[0] > u.length) break;
        let raw = s[0] === 1 ? u[i + 2] : (u[i + 2] << 8) | u[i + 3];
        if (raw >= (s[0] === 1 ? 0x80 : 0x8000)) raw -= s[0] === 1 ? 0x100 : 0x10000;
        const v = raw * s[1];
        if (v >= s[2] && v <= s[3]) out[did] = v;
        i += 2 + s[0];
    }
    return out;
}

/** Each cylinder's knock retard (degrees, 0 and up) from the six angles and the mean retard; null without all six angles. */
function retards(angles, mean) {
    if (!angles.every(isNum)) return null;
    // without the mean retard: against the most advanced cylinder (then a pull on all of them at once doesn't show)
    const base = isNum(mean) ? angles.reduce((a, b) => a + b, 0) / angles.length + Math.abs(mean) : Math.max.apply(null, angles);
    return angles.map((a) => Math.max(0, base - a));
}

class Tuning {
    constructor(log) {
        this.log = log;
        this.pedal = null; this.pedalAt = 0;          // %, the car's signal
        this.ecuPedal = null; this.ecuAt = 0;         // %, the engine unit's
        this.timing = null; this.retard = null; this.valuesAt = 0;
        this.single = false; this.dead = {};          // one identifier a request; the ones the engine unit hasn't got
        this.misses = 0; this.askAt = 0; this.busy = false; this.told = {};
        this.top = { signal: null, engine: null };    // the highest pedal values seen (for the log)
        this.reset();
    }

    reset() { this.run = null; this.wot = false; }

    _once(k, msg) { if (!this.told[k]) { this.told[k] = true; this.log.info('tuning: ' + msg); } }

    /** The SOME/IP pedal signal. */
    feedPedal(v, now) {
        const raw = v && typeof v === 'object' ? v.actualValueAngleAcceleratorPedal : v;
        const pct = isNum(raw) ? raw * 0.025 : NaN;
        if (!(pct >= -2 && pct <= 102)) return;       // not a position (the "no value" numbers)
        this._once('signal', 'the car sends the accelerator pedal (' + pct.toFixed(1) + ' %)');
        this.pedal = pct; this.pedalAt = now || Date.now();
        if (!isNum(this.top.signal) || pct > this.top.signal) this.top.signal = pct;
    }

    /** Values of the engine unit: { did: number } (parse). */
    feedEngine(m, now) {
        now = now || Date.now();
        if (isNum(m[PEDAL])) {
            this.ecuPedal = m[PEDAL]; this.ecuAt = now;
            if (!isNum(this.top.engine) || m[PEDAL] > this.top.engine) this.top.engine = m[PEDAL];
        }
        const a = ANGLES.map((d) => m[d]), r = retards(a, m[MEAN]);
        if (isNum(a[0]) || r) { this.timing = isNum(a[0]) ? a[0] : null; this.retard = r; this.valuesAt = now; }
    }

    /** The throttle now, %, or null. */
    throttle(now) {
        const s = this.pedal, e = isNum(this.ecuPedal) && now - this.ecuAt < ENGINE_FRESH_MS ? this.ecuPedal : null;
        if (!isNum(s)) return e;
        if (e === null) return now - this.pedalAt < PEDAL_LOST_MS || s < ASK_PCT ? s : null;
        if (now - this.pedalAt < PEDAL_QUIET_MS) return s < ASK_PCT ? s : Math.max(s, e);
        return e;          // the signal went quiet (sent on a change only?): the engine unit's word
    }

    /** Is the engine unit worth asking now? */
    wants(now) {
        if (this.misses >= 3 && now - this.askAt < RETRY_MS) return false;
        if (ALL.every((d) => this.dead[d])) return false;
        if (!isNum(this.pedal)) return true;
        if (this.pedal >= ASK_PCT) return true;
        return now - this.pedalAt > PEDAL_LOST_MS && now - this.askAt >= 1000;
    }

    /** Ask the engine unit once (link: the kit's ReadOnlyDiag). Never rejects. */
    async poll(link, ecu) {
        if (this.busy || !this.wants(Date.now())) return;
        this.busy = true; this.askAt = Date.now();
        try {
            const m = {};
            let got = false;
            if (!this.single) {
                const u = await link.readMany(ecu, ALL, 1000);
                if (u && u[0] === 0x62) {
                    Object.assign(m, parse(u)); got = true;
                    // some left out (an engine unit answers only the ones it has): said once
                    const gone = ALL.filter((d) => !(d in m));
                    this._once('many', 'engine unit: ' + (gone.length ? 'no ' + gone.map((d) => d.toString(16).toUpperCase()).join(', ') : 'all values') + ' in one request');
                } else if (u && u[0] === 0x7F && u[2] !== 0x21) {
                    this.single = true; got = true;
                    this._once('single', 'engine unit refuses them in one request (' + u[2].toString(16) + '), asked one by one');
                }
            } else {
                for (const d of ALL.filter((x) => !this.dead[x])) {
                    const u = await link.read(ecu, d, 1000);
                    if (!u) break;
                    got = true;
                    if (u[0] === 0x62) Object.assign(m, parse(u));
                    else if (u[2] === 0x31 || u[2] === 0x11 || u[2] === 0x12) { this.dead[d] = true; this.log.info('tuning: the engine unit has no ' + d.toString(16).toUpperCase()); }
                }
            }
            if (got) { this.misses = 0; this.feedEngine(m, Date.now()); }
            else if (++this.misses === 3) this.log.info('tuning: no answer from the engine unit, asked every ' + RETRY_MS / 1000 + ' s');
        } catch (e) { this.misses++; this._once('err', 'engine unit: ' + (e && e.message || e)); }
        this.busy = false;
    }

    /** Every tick: boost in bar or null. */
    step(now, boost) {
        const t = this.throttle(now), wot = isNum(t) && t >= WOT_PCT;
        if (wot) {
            if (!this.run) this.run = { boost: null, timing: null, knock: [null, null, null, null, null, null], at: now, from: now };
            const r = this.run;
            r.at = now;
            if (isNum(boost) && (r.boost === null || boost > r.boost)) r.boost = boost;
            // only values read since the throttle was down
            if (!this.wot) this.wotAt = now;
            if (this.valuesAt >= this.wotAt && now - this.valuesAt < ENGINE_FRESH_MS) {
                if (isNum(this.timing)) r.timing = this.timing;
                if (this.retard) this.retard.forEach((v, i) => { if (r.knock[i] === null || v > r.knock[i]) r.knock[i] = v; });
            }
        } else if (this.run) {
            if (this.wot) {
                // for comparing with a tuning app's own log
                const r = this.run, f = (v, n) => (isNum(v) ? v.toFixed(n) : '--');
                this.log.info('tuning run: max boost ' + f(r.boost, 2) + ' bar, cylinder 1 timing ' + f(r.timing, 1) + ', knock retard ' + r.knock.map((v) => f(v, 1)).join(' ') +
                    '; highest pedal so far: signal ' + f(this.top.signal, 1) + ' %, engine unit ' + f(this.top.engine, 1) + ' %');
            }
            if (now - this.run.at >= HOLD_MS) this.run = null;
        }
        this.wot = wot;
    }

    /** The readings show: at full throttle and for HOLD_MS after. */
    shown() { return this.run !== null; }
    boost() { return this.run ? this.run.boost : null; }
    angle() { return this.run ? this.run.timing : null; }
    /** Six retards in degrees, null where there is none. */
    knock() { return this.run ? this.run.knock : [null, null, null, null, null, null]; }

    /** Made-up values for the demo drive and "Play demo": full throttle by the engine's torque; cylinder 3 past 3 degrees high up. */
    demo(d, now) {
        const full = isNum(d.torque) && d.torque >= 200, k = Math.min(1, Math.max(0, ((d.rpm || 0) - 2500) / 4500));
        this.pedal = full ? 100 : 20; this.pedalAt = now; this.ecuPedal = null;
        this.timing = 3 + 9 * k; this.valuesAt = now;
        this.retard = [0.4, 0, d.rpm > 6000 ? 3.8 : 0.8, 0.4, 1.5 * k, 0];
    }
}

module.exports = { Tuning, parse, retards, PEDAL_IF, ANGLES, MEAN, PEDAL, HOLD_MS };
