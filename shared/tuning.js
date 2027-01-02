'use strict';
/**
 * tuning.js - the Tuning HUD layout's readings (hud/layouts/tuning.json, asked for Jan 1 2027): the highest boost, cylinder 1's
 * ignition timing and how far knock control pulls each cylinder's ignition, of a full-throttle run.
 *
 * A run starts once the throttle reaches WOT_PCT (95 %; 99 % until 0.18.3; lowered on Jason's ask, nothing showed on a full press). Below it nothing more is recorded, the run's readings stay up for
 * HOLD_MS (15 s; 30 s until 0.18.4) and then go; back at WOT_PCT within that it is still the same run (a lift to change gear). Kept: the
 * highest boost, the most each cylinder's knock reached, the last full-throttle timing of cylinder 1.
 *
 * Where it comes from (identifiers and factors: cauliflowermossgrape/idrive7-apps live_data, MIT; B58 / S58 engine units,
 * DME8FF). NOT YET CHECKED ON A CAR:
 *   throttle   the engine unit's own pedal value (5814, else 480B), in % by BMW's own scaling. The car's pedal signal (SOME/IP
 *              AcceleratorPedal.AngleAcceleratorPedal) has no known scale: taken as 0.025 % a step (to 0.18.3) the readings came
 *              up at a light throttle in Jason's car and not on a full press, as they would if a full press were 8192 steps and
 *              not 4000. So it only tells, against its own highest value, that the pedal was lifted; it stands in for the
 *              engine unit's value only where there is none.
 *   timing     4A49 .. 4A4F, each cylinder's ignition angle (0.1 degree)
 *   knock      no identifier gives a cylinder's knock retard; 554C is the MEAN of the cylinders' retards (0.375 degree). With
 *              the angles: a cylinder's retard = the mean angle + the mean retard - its own angle. True as far as the engine
 *              gives every cylinder the same base angle. Its sign differs between sources, so only its size is used.
 *
 * The engine unit is only read (0x22, and OBD 0x01 for the timing where it has no 4A49 / 59FA). While the layout shows and the
 * engine runs, each identifier is first asked for on its own, pedal up or down, so what this engine unit has is known before
 * the first pull (before 0.18.2 they were asked for only at full throttle and all
 * eight in one request, with no other way tried when that stayed unanswered: on Jason's car, Jan 2 2027, boost showed but no
 * timing and no knock. That this was why is likely, not proven). Then, near the
 * floor (from ASK_PCT up), the ones it has as quickly as it answers: in one request, in halves where it doesn't take that,
 * one by one where it doesn't take those either. Off the pedal: once every IDLE_MS, for the Settings tab's lines (lines()).
 * Values read one after another are brought to the same moment (between each one's last two readings) before the knock retard
 * is worked out of them: the timing climbs through a pull, and cylinders read at different times would look like knock.
 */
const WOT_PCT = 95, ASK_PCT = 80, HOLD_MS = 15000;
const ENGINE_FRESH_MS = 2000, PEDAL_EVERY_MS = 250, PULL_PEDAL_MS = 400, SETTLE_MS = 300, PEDAL_LOST_MS = 10000;
const RETRY_MS = 2000;               // the engine unit gives no answer: asked this far apart
const RAW_MAX = 20000, RAW_FULL = 4200;   // the pedal signal: over this no position; over this it can't be 0.025 % a step
const IDLE_MS = 2000, TRIES = 3, REPROBE_MS = 5000, WAIT_MS = 1500, BATCH_MS = 700, ONE_MS = 400, SKEW_MS = 2500;
const ACTUAL = 0x59FA, ADVANCE = 'OBD 0E';   // the timing where cylinder 1's own isn't there: the engine's (not one cylinder's)
const ANGLES = [0x4A49, 0x4A4A, 0x4A4C, 0x4A4D, 0x4A4E, 0x4A4F], MEAN = 0x554C, PEDAL = 0x5814, PEDAL2 = 0x480B;
// identifier -> bytes, factor, the range a real value has
const IDS = { [MEAN]: [1, 0.375, -48, 48], [PEDAL]: [2, 0.01220703, -5, 110], [PEDAL2]: [2, 0.01220703, -5, 110], [ACTUAL]: [1, 0.75, -60, 70] };
ANGLES.forEach((d) => { IDS[d] = [2, 0.1, -60, 70]; });
const ALL = [PEDAL].concat(ANGLES, [MEAN]);
const label = (d) => (typeof d === 'number' ? d.toString(16).toUpperCase() : d);
const PEDAL_IF = 'de.bmw.powertrain.AcceleratorPedal';
const isNum = (v) => typeof v === 'number' && isFinite(v);

/** A positive 0x22 reply's values: { did: number }, without the ones that are out of range. Stops at anything unknown. seen: gets every one answered. */
function parse(u, seen) {
    const out = {};
    if (!u || u[0] !== 0x62) return out;
    for (let i = 1; i + 2 < u.length;) {
        const did = (u[i] << 8) | u[i + 1], s = IDS[did];
        if (!s || i + 2 + s[0] > u.length) break;
        let raw = s[0] === 1 ? u[i + 2] : (u[i + 2] << 8) | u[i + 3];
        if (raw >= (s[0] === 1 ? 0x80 : 0x8000)) raw -= s[0] === 1 ? 0x100 : 0x10000;
        const v = raw * s[1];
        if (seen) seen[did] = true;
        if (v >= s[2] && v <= s[3]) out[did] = v;
        i += 2 + s[0];
    }
    return out;
}

/**
 * Each cylinder's knock retard (degrees, 0 and up) from the six angles and the mean retard, null for a cylinder without an
 * angle; null altogether with fewer than four angles (nothing to compare with). Without the mean retard, or with a cylinder
 * missing: against the most advanced cylinder (then a pull on all of them at once doesn't show).
 */
function retards(angles, mean) {
    const have = angles.filter(isNum);
    if (have.length < 4) return null;
    const base = isNum(mean) && have.length === angles.length ? have.reduce((a, b) => a + b, 0) / have.length + Math.abs(mean) : Math.max.apply(null, have);
    return angles.map((a) => (isNum(a) ? Math.max(0, base - a) : null));
}

class Tuning {
    constructor(log) {
        this.log = log;
        this.pedal = null; this.pedalAt = 0; this.pedalRaw = null;   // the car's signal
        this.ecuPedal = null; this.ecuAt = 0;         // %, the engine unit's
        this.timing = null; this.timingAt = 0; this.retard = null; this.retardAt = 0; this.retardFrom = 0;
        this.size = ALL.length; this.sizeMiss = 0; this.sized = false;    // identifiers a request: 8, 4 or 1, as the engine unit takes them
        this.state = {}; this.tries = {}; this.triedAt = {};   // per identifier: 'ok', a refusal ('31'), 'silent'; how often asked in vain
        this.last = {}; this.next = 0; this.roundAt = 0; this.linkErr = '';
        this.misses = 0; this.askAt = 0; this.busy = false; this.told = {};
        this.top = { signal: null, engine: null };    // the highest pedal values seen (for the log)
        this.reset();
    }

    reset() { this.run = null; this.wot = false; }

    _once(k, msg) { if (!this.told[k]) { this.told[k] = true; this.log.info('tuning: ' + msg); } }

    /** The SOME/IP pedal signal. */
    feedPedal(v, now) {
        const raw = v && typeof v === 'object' ? v.actualValueAngleAcceleratorPedal : v;
        if (!(raw >= 0 && raw <= RAW_MAX)) return;       // not a position (the "no value" numbers)
        this._once('signal', 'the car sends the accelerator pedal (' + raw + ')');
        this.pedalRaw = raw; this.pedalAt = now || Date.now();
        if (!isNum(this.top.signal) || raw > this.top.signal) this.top.signal = raw;
        this.pedal = Math.min(100, this.top.signal > RAW_FULL ? raw / 81.92 : raw * 0.025);
    }

    /** Has the engine unit a pedal value of its own? */
    _ownPedal() { return this.state[PEDAL] === 'ok' || this.state[PEDAL2] === 'ok'; }

    /** Values of the engine unit: { did: number } (parse). */
    feedEngine(m, now) {
        now = now || Date.now();
        const p = isNum(m[PEDAL]) ? m[PEDAL] : m[PEDAL2];
        if (isNum(p)) {
            this.ecuPedal = p; this.ecuAt = now;
            if (!isNum(this.top.engine) || p > this.top.engine) this.top.engine = p;
        }
        Object.keys(m).forEach((k) => {
            const d = k === ADVANCE ? k : Number(k), was = this.last[d];
            this.last[d] = { v: m[k], t: now, v0: was ? was.v : m[k], t0: was ? was.t : now };
        });
        const t = [ANGLES[0], ACTUAL, ADVANCE].find((d) => isNum(m[d]));
        // another reading of the timing stands in only where cylinder 1's own isn't there
        if (t !== undefined && (t === ANGLES[0] || this.state[ANGLES[0]] !== 'ok')) { this.timing = m[t]; this.timingAt = now; }
        const r = this._retardsNow(now);
        if (r && r.at !== this.retardAt) { this.retard = r.v; this.retardAt = r.at; this.retardFrom = r.from; }
        // kept only once a pedal value read with or after them says the pedal is still down: the timing of a lift isn't the pull's
        if (isNum(p) && p >= WOT_PCT && this.wot) this._keep(now);
    }

    /** The values into the run: read since the throttle was down, and the timing had its moment to come down with it. */
    _keep(now) {
        const r = this.run, since = this.wotAt + SETTLE_MS;
        if (!r) return;
        if (isNum(this.timing) && this.timingAt >= since && now - this.timingAt < SKEW_MS) r.timing = this.timing;
        if (this.retard && this.retardFrom >= since && now - this.retardAt < SKEW_MS) this.retard.forEach((v, i) => { if (isNum(v) && (r.knock[i] === null || v > r.knock[i])) r.knock[i] = v; });
    }

    /** The knock retards at the latest moment all the values are known for, or null: each value between its last two readings. */
    _retardsNow(now) {
        // a value whose replies got lost is left out (they do on a busy link: Jason's car in Live Data, cylinder 5 and the mean
        // retard "no reply" among values that answered)
        const use = ANGLES.concat([MEAN]).map((d) => this.last[d]).map((x) => (x && now - x.t < SKEW_MS ? x : null));
        const L = use.filter(Boolean);
        if (use.slice(0, 6).filter(Boolean).length < 4) return null;
        const at = Math.min.apply(null, L.map((x) => x.t));
        const v = use.map((x) => (!x ? null : x.t === at ? x.v : x.t0 <= at && at - x.t0 < SKEW_MS ? x.v0 + (x.v - x.v0) * (at - x.t0) / (x.t - x.t0) : null));
        // from: the earliest reading in it
        const from = Math.min.apply(null, use.map((x, i) => (v[i] === null ? at : x.t === at ? at : x.t0)));
        return { at, from, v: retards(v.slice(0, 6), v[6]) };
    }

    /** The throttle now, %, or null. */
    throttle(now) {
        const e = isNum(this.ecuPedal) && now - this.ecuAt < ENGINE_FRESH_MS ? this.ecuPedal : null;
        if (e !== null || this._ownPedal()) {
            // lifted since the engine unit's last answer: the signal, quicker, is well under its highest
            const up = e !== null && isNum(this.pedalRaw) && this.pedalAt > this.ecuAt && this.pedalRaw < 0.85 * this.top.signal;
            return up ? Math.min(e, WOT_PCT - 1) : e;
        }
        if (this.made) return this.pedal;                          // the demo's
        if (!this.state[PEDAL] && !this.linkErr) return null;      // not asked yet whether it has one
        return isNum(this.pedal) && (now - this.pedalAt < PEDAL_LOST_MS || this.pedal < ASK_PCT) ? this.pedal : null;
    }

    /** Near full throttle (or nothing to tell by): the engine unit is asked as quickly as it answers. */
    _pressing(now) {
        if (this._ownPedal()) return isNum(this.ecuPedal) && this.ecuPedal >= ASK_PCT;
        return !isNum(this.pedal) || this.pedal >= ASK_PCT;
    }

    /** The identifiers still to be found out about, the cylinders' timing first. */
    _unknown(now) {
        // the pedal first: nothing shows without it
        const want = [PEDAL].concat(ANGLES, [MEAN]);
        if (this.state[PEDAL] && this.state[PEDAL] !== 'ok') want.splice(1, 0, PEDAL2);
        if (this.state[ANGLES[0]] && this.state[ANGLES[0]] !== 'ok') want.push(ACTUAL);
        if (this.state[ACTUAL] && this.state[ACTUAL] !== 'ok') want.push(ADVANCE);
        const open = want.filter((d) => !this.state[d]);
        if (open.length) return open;
        // one that stayed silent may only have been slow: again now and then, not during a pull
        return this._pressing(now) && (this._ownPedal() || isNum(this.pedal)) ? [] : want.filter((d) => this.state[d] === 'silent' && now - this.triedAt[d] >= REPROBE_MS);
    }

    /** Is the engine unit worth asking now? */
    wants(now) {
        if (this.misses >= (this._have().length ? 8 : 3) && now - this.askAt < RETRY_MS) return false;
        if (this._unknown(now).length) return true;
        if (!this._have().length) return false;
        // how many it takes at once is found out off the pedal too, not in the pull
        return !this.sized || this._pressing(now) || now - this.askAt >= (this._ownPedal() ? PEDAL_EVERY_MS : IDLE_MS);
    }

    _have() { return ANGLES.concat([MEAN, PEDAL, PEDAL2, ACTUAL, ADVANCE]).filter((d) => this.state[d] === 'ok'); }

    /** One identifier (or OBD's timing advance) on its own: { m: values } or { why }; null without an answer. */
    async _one(link, ecu, d, wait) {
        const obd = d === ADVANCE;
        const u = obd ? await link.physical(ecu, 0x01, [0x0E], wait || WAIT_MS, (x) => (x[0] === 0x41 && x[1] === 0x0E) || (x[0] === 0x7F && x[1] === 0x01))
            : await link.read(ecu, d, wait || WAIT_MS);
        if (!u) return null;
        if (u[0] === 0x7F) return { why: label(u[2]).padStart(2, '0') };
        if (obd) return u.length > 2 ? { m: { [ADVANCE]: u[2] / 2 - 64 }, ok: true } : { why: 'short' };
        const seen = {};
        return { m: parse(u, seen), ok: !!seen[d] };
    }

    /** Ask the engine unit once (link: the kit's ReadOnlyDiag). Never rejects. */
    async poll(link, ecu) {
        const now = Date.now();
        if (this.busy || !this.wants(now)) return;
        this.busy = true; this.askAt = now;
        try {
            const open = this._unknown(now);
            let got = false;
            if (open.length) got = await this._find(link, ecu, open[0]);
            else got = await this._round(link, ecu);
            this.linkErr = '';
            if (got) this.misses = 0;
            else if (++this.misses === (this._have().length ? 8 : 3)) this.log.info('tuning: no answer from the engine unit, asked every ' + RETRY_MS / 1000 + ' s');
        } catch (e) { this.misses++; this.linkErr = String(e && e.message || e); this._once('err', 'engine unit: ' + this.linkErr); }
        this.busy = false;
    }

    /** What the engine unit says to one identifier: kept in state. */
    async _find(link, ecu, d) {
        const r = await this._one(link, ecu, d);
        this.triedAt[d] = Date.now();
        const settle = (st) => { if (this.state[d] !== st) { this.state[d] = st; this.log.info('tuning: ' + label(d) + ' ' + (st === 'ok' ? 'is there' : st === 'silent' ? 'gets no answer' : 'refused (' + st + ')')); } };
        if (r && r.m) {
            settle(r.ok ? 'ok' : 'not read');
            this.feedEngine(r.m, Date.now());
        } else if (r && r.why !== '21') settle(r.why);             // 21: busy, asked again
        else if ((this.tries[d] = (this.tries[d] || 0) + 1) >= TRIES) { this.tries[d] = 0; settle('silent'); }
        return !!r;
    }

    /** The values it has, `size` in a request; one request a call, in turn. */
    async _round(link, ecu) {
        const have = this._have(), dids = have.filter((d) => d !== ADVANCE);
        if (this.next >= have.length) this.next = 0;
        // the pedal often enough to see a pull start and end; off the pedal only it, and the rest every IDLE_MS
        const ped = [PEDAL, PEDAL2].find((d) => this.state[d] === 'ok');
        const now = Date.now(), idle = this.sized && !this._pressing(now) && now - this.roundAt < IDLE_MS;
        if (ped && (idle || (this.size < ALL.length && !this.pedalTurn && now - this.ecuAt > PULL_PEDAL_MS))) {
            this.pedalTurn = true;
            const r = await this._one(link, ecu, ped, ONE_MS);
            if (r && r.m) this.feedEngine(r.m, Date.now());
            return !!r;
        }
        this.pedalTurn = false; this.roundAt = now;
        if (this.size === 1 || have[this.next] === ADVANCE || dids.length === 1) {
            this.sized = true;
            const r = await this._one(link, ecu, have[this.next++], ONE_MS);
            if (r && r.m) this.feedEngine(r.m, Date.now());
            return !!r;
        }
        const ask = dids.slice(this.next, this.next + this.size);
        const u = await link.readMany(ecu, ask, BATCH_MS), seen = {}, m = parse(u, seen);
        if (u && u[0] === 0x7F && u[2] === 0x21) return true;      // busy
        if (ask.every((d) => seen[d])) {
            this.next += ask.length; this.sizeMiss = 0;
            this.sized = true;
            this._once('size' + this.size, 'the engine unit answers ' + ask.length + ' identifiers in one request');
            this.feedEngine(m, Date.now());
            return true;
        }
        this.feedEngine(m, Date.now());
        // refused, unanswered or some left out although each is there on its own: fewer at a time (a lost reply now and then isn't it)
        if ((u && u[0] === 0x7F) || ++this.sizeMiss >= 3) {
            this.size = this.size > 4 ? 4 : 1; this.sizeMiss = 0; this.next = 0;
            this.log.info('tuning: asked for ' + ask.length + ' at once the engine unit ' + (!u ? 'gives no answer' : u[0] === 0x7F ? 'refuses (' + label(u[2]) + ')' : 'leaves some out') + '; now ' + this.size + ' at a time');
        }
        return true;                                               // the unit is there: no pause
    }

    /** For the Settings tab: what the engine unit gives, to be read off in the car. */
    lines() {
        const f = (v) => (isNum(v) ? v.toFixed(1) : '--'), st = (d) => (this.state[d] === 'ok' ? 'ok' : this.state[d] || '..');
        if (this.linkErr) return ['Engine data: ' + this.linkErr];
        if (!this.triedAt[ANGLES[0]] && !isNum(this.timing)) return ['Engine data: starts with the engine running'];
        const at = (d) => (this.last[d] ? this.last[d].v : null);
        return ['Engine data: timing ' + f(this.timing) + ', knock mean ' + f(at(MEAN)) + ', pedal ' + f(this.ecuPedal) + ' %, highest ' + f(this.top.engine) + ' % (signal ' + (isNum(this.pedalRaw) ? this.pedalRaw + ', ' + this.top.signal : '--') + ')',
            'Cylinders ' + (ANGLES.every((d) => st(d) === st(ANGLES[0])) ? 'all ' + st(ANGLES[0]) : ANGLES.map(st).join(' ')) + ', 554C ' + st(MEAN) + ', 5814 ' + st(PEDAL)
                + (this.state[ACTUAL] ? ', 59FA ' + st(ACTUAL) : '') + (this.state[ADVANCE] ? ', 0E ' + st(ADVANCE) : '') + ', ' + this.size + ' at once'];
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
            if (!this._ownPedal()) this._keep(now);        // else with the engine unit's pedal value (feedEngine)
        } else if (this.run) {
            if (this.wot) {
                // for comparing with a tuning app's own log
                const r = this.run, f = (v, n) => (isNum(v) ? v.toFixed(n) : '--');
                this.log.info('tuning run: max boost ' + f(r.boost, 2) + ' bar, cylinder 1 timing ' + f(r.timing, 1) + ', knock retard ' + r.knock.map((v) => f(v, 1)).join(' ') +
                    '; highest pedal so far: signal ' + f(this.top.signal, 0) + ', engine unit ' + f(this.top.engine, 1) + ' %');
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
        this.made = true; this.pedal = full ? 100 : 20; this.pedalAt = now; this.ecuPedal = null;
        this.timing = 3 + 9 * k; this.timingAt = now; this.retardAt = now; this.retardFrom = now;
        this.retard = [0.4, 0, d.rpm > 6000 ? 3.8 : 0.8, 0.4, 1.5 * k, 0];
    }
}

module.exports = { Tuning, parse, retards, PEDAL_IF, ANGLES, MEAN, PEDAL, HOLD_MS };
