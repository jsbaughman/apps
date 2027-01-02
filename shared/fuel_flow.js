'use strict';
/**
 * fuel_flow.js - the fuel the engine burns now, for an economy gauge (Classico's MPG needle; hud.js _cons).
 *
 * Asked from the engine unit, read-only, twice a second while such a gauge shows and the engine runs. Identifiers and factors:
 * cauliflowermossgrape/idrive7-apps, redline/fuel.js (MIT), whose own note says they come from the catalogue and were not yet
 * checked on a car. The first that answers is kept:
 *   5656     the unit's own fuel volume flow, 0.00119209 ml/s a step
 *   OBD 5E   engine fuel rate, 0.05 l/h a step
 *   4521     fuel mass flow, 0.1 kg/h a step, over petrol's 0.745 kg/l
 * 5656 and 4521 are one engine unit's: a V8 with two (18 and 19) burns both, so the second one is asked as well and added.
 */
const POLL_MS = 500, STALE_MS = 3000, TAU_MS = 1000, RETRY_MS = 15000, TIMEOUT_MS = 1000;
const SECOND = 0x13, SECOND_TRIES = 3;
const LIST = [
    { did: '5656', bytes: 2, factor: 0.00119209 * 3.6, min: 0, max: 200, own: true },
    { obd: '5E', bytes: 2, factor: 0.05, min: 0, max: 200 },
    { did: '4521', bytes: 2, factor: 0.1 / 0.745, min: 0, max: 200, own: true },
].map((c) => Object.assign({ at: 0, offset: 0, timeoutMs: TIMEOUT_MS }, c));
const isNum = (v) => typeof v === 'number' && isFinite(v);
const label = (c) => (c.obd ? 'OBD ' + c.obd : c.did);

class FuelFlow {
    constructor(log) {
        this.log = log;
        this.v = null; this.at = 0;          // l/h, smoothed; when it was last read
        this.askAt = 0; this.misses = 0;
        this.pick = -1;                      // which of LIST answers
        this.second = null;                  // a second engine unit: true / false, null not known yet
        this.secondTries = 0;
    }

    /** Is it time to ask? `running`: the engine turns. */
    wants(now, running) { return running && now - this.askAt >= (this.misses < 3 ? POLL_MS : RETRY_MS); }

    /** Ask once (rd: the kit's DidReader). Never rejects. */
    async poll(rd) {
        this.askAt = Date.now();
        try {
            let v = null;
            const order = this.pick >= 0 && this.misses < 3 ? [this.pick] : LIST.map((c, i) => i);
            for (const i of order) {
                v = await rd.read(LIST[i]);
                if (!isNum(v)) continue;
                if (i !== this.pick) { this.pick = i; this.log.info('fuel flow: ' + v.toFixed(2) + ' l/h from the engine unit (' + label(LIST[i]) + ')'); }
                break;
            }
            if (isNum(v) && LIST[this.pick].own && this.second !== false) {
                const b = await rd.read(Object.assign({}, LIST[this.pick], { ecu: SECOND }));
                if (isNum(b)) {
                    if (!this.second) { this.second = true; this.log.info('fuel flow: a second engine unit, both added'); }
                    v += b;
                } else if (this.second) v = null;          // half the engine is no reading
                else if (++this.secondTries >= SECOND_TRIES) this.second = false;
            }
            if (isNum(v)) { this.misses = 0; this.feed(v, Date.now()); return; }
            if (++this.misses === 3) this.log.info('fuel flow: the engine unit gives none (' + LIST.map((c) => label(c) + ': ' + ((rd.raws[rd.key(c)] || {}).why || '?')).join('; ') + '); asked again every ' + RETRY_MS / 1000 + ' s');
        } catch (e) { this.misses++; this.log.info('fuel flow: ' + (e && e.message || e)); }
    }

    feed(v, now) {
        const dt = now - this.at;
        this.v = isNum(this.v) && dt < STALE_MS ? this.v + (v - this.v) * (1 - Math.exp(-dt / TAU_MS)) : v;
        this.at = now;
    }

    /** l/h now, or null. `running` false (electric driving, auto start-stop): 0 once the engine unit has given a flow. */
    lph(now, running) {
        if (!running) return this.pick >= 0 ? 0 : null;
        return isNum(this.v) && now - this.at < STALE_MS ? this.v : null;
    }
}

module.exports = { FuelFlow, LIST };
