'use strict';
/**
 * start_mode.js - which drive mode the car will most likely be in at the next start, so the cluster opens with that
 * mode's theme instead of the plain "Theme" setting's while the car hasn't said yet ("Change with the drive mode").
 *
 * Kept in <data>/drive_mode.json: "last" the mode the car was last in, "start" the one it came up in, "keeps" whether
 * it came up in the one it was last in (some cars keep the mode over a switch-off, others go back to Comfort). A start
 * tells which only when "last" and the mode before it differ, so until one has, "last" is used.
 * "mDrive": the mode came from M Drive (an M car), whose FES says Comfort whatever the mode is: hud.js then doesn't
 * believe that Comfort at the next start either.
 *
 *   const sm = new StartMode(dataDir, log);
 *   sm.guess()                          -> { mode, variant } or null (nothing kept yet)
 *   sm.feed(mode, variant, mDrive, t)   every drive mode the car reports
 * Plain Node 8 (the car's 8.16.2).
 */
const fs = require('fs');
const path = require('path');
const { saveJson } = require('./kit/save');

const SETTLE_MS = 5000;     // modes this soon after the first are still the car coming up (FES, then M Drive), not the driver
const MODES = ['comfort', 'sport', 'eco'];
const keyOf = (mode, variant) => mode + (variant ? '|' + variant : '');
const valid = (k) => typeof k === 'string' && MODES.indexOf(k.split('|')[0]) >= 0;

class StartMode {
    constructor(dataDir, log) {
        this.log = log;
        this.file = path.join(dataDir || '.', 'drive_mode.json');
        this.was = {};                 // the earlier drives' word, as it was at this start
        try { const o = JSON.parse(fs.readFileSync(this.file, 'utf8')); if (o && valid(o.last)) this.was = o; } catch (e) { /* none yet */ }
        this.now = Object.assign({}, this.was);
        this.mDrive = this.was.mDrive === true;
        this.firstAt = null;
    }

    guess() {
        const k = this.was.keeps === false && valid(this.was.start) ? this.was.start : this.was.last;
        if (!valid(k)) return null;
        const p = k.split('|');
        return { mode: p[0], variant: p[1] || null };
    }

    feed(mode, variant, mDrive, t) {
        const k = keyOf(mode, variant), n = Object.assign({}, this.now, { last: k, mDrive: mDrive === true });
        if (this.firstAt === null) this.firstAt = t;
        if (t - this.firstAt < SETTLE_MS) {
            n.start = k;
            if (k === this.was.last) { if (this.was.start !== this.was.last) n.keeps = true; else n.keeps = this.was.keeps; }
            else if (this.was.last) n.keeps = false;
        }
        if (JSON.stringify(n) === JSON.stringify(this.now)) return;
        this.now = n;
        try { saveJson(this.file, n); } catch (e) { this.log.warn('drive mode: cannot save ' + this.file + ' (' + e.message + ')'); }
    }
}

module.exports = StartMode;
