'use strict';
/**
 * Layouts ({ schemaVersion: 2, name, theme?, widgets[] }), for the HUD or the cluster. The built-in ones are
 * hud/layouts/<name>.json (packed into hud.pack by the build). A file of the same
 * name in the app's data folder, <data>/layouts/<name>.json, overrides it: that is
 * where scripts/deploy.sh pushes an edited layout, and the folder is watched, so
 * the HUD picks it up without a restart. Which layout shows is the "hudLayout"
 * setting. Every layout is checked before use; a bad one is refused with the reason.
 */
const fs = require('fs');
const path = require('path');
const data = require('./hud_data');
const visible = require('./visible');
const sensors = require('./sensors');

const TYPES = {
    text: ['text', 'font'],
    limitsign: ['font', 'wordFont', 'roundFont', 'round3Font'],   // the speed limit sign (limit_sign.js)
    scale: ['font'],
    stripe: [],
    shiftbar: [],
    arc: ['signal', 'min', 'max'],
    revbar: ['barH'],
    turev: ['barH'],
    tubars: ['bars'],
    lights: [],
    badge: ['text', 'font', 'tone'],
    fill: [],
    box: [],
    grid: [],
    gridlabels: ['font'],
    segbar: ['signal', 'max'],
    mdash: [],
    sdash: ['geo', 'k', 'band', 'ticks', 'fuelSeg', 'oilSeg', 'strip', 'topEnd'],
    mview: ['path', 'scale', 'dial', 'dialAng', 'line'],
    vdash: ['tach', 'segs'],
    cdash: ['tach'],
    ldash: ['arc'],
    rdash: ['tach', 'left', 'right', 'bars', 'fuel', 'car'],
    rneedle: ['tach'],
    hfloor: ['panels', 'arc'],
    hdash: ['arc', 'ang'],
    vibase: ['geo', 'aim', 'bar', 'card'],
    vitach: ['tach'],
    pitach: [],
    pibars: ['bars'],
    pityre: ['car'],
    cotach: ['mask', 'weave'],
    cobars: ['bars'],
    twbar: ['bars', 'cfg'],
    fitach: ['mask', 'centre', 'box'],
    fibars: ['boost', 'arcs', 'fuel'],
    twarc: ['mask', 'centre', 'knots', 'signal'],
    anband: ['mask', 'lvl'],
    anlad: ['lads'],
    anlights: ['lights'],
    sktach: ['mask', 'depth', 'knots', 'pink', 'red'],
    sklights: ['lights'],
    skbars: ['bars'],
    pgtach: ['foot', 'frame', 'knots', 'amber', 'red'],
    pglights: ['lights'],
    pgbars: ['bars'],
    pgface: ['mask', 'eyes'],
    tdtach: ['marks', 'mask'],
    srtach: ['marks', 'mask'],
    gstach: [],
    gslights: ['lights'],
    gsbars: ['bars'],
    pctach: ['hub', 'ring', 'knots', 'mask'],
    pclights: ['lights'],
    pcbars: ['bars'],
    vntach: ['mask', 'depth', 'knots', 'trail'],
    vnlights: ['lights'],
    vnbars: ['bars'],
    cotyre: ['mask'],
    coflame: ['tips', 'mid'],
    sptach: ['mask', 'depth', 'knots', 'centre'],
    zatach: ['mask', 'knots', 'vp', 'level'],
    rttach: ['bar'],
    swbar: ['bars', 'cfg'],
    cineedle: ['needles'],
    bmneedle: ['needles'],
    citach: ['needles'],
    crtach: ['tach', 'band', 'needle'],
    crfuel: ['arc'],
    crbars: ['bars'],
    nobase: ['geo', 'card', 'tile', 'prog'],
    notach: ['tach'],
    noneedle: ['tach'],
    nobars: ['fuel', 'bars', 'div'],
    nomark: ['curve', 'pod'],
    aestrip: [],
    adash: ['rail', 'scale', 'car', 'fuel'],
    mtach: ['side', 'y0', 'y8', 'ym', 'xm', 'kTop', 'kBot', 'wBot', 'wTop'],
    icon: ['icon'],
    swatch: [],
    swatchimg: [],
    boxes: ['boxes'],
    atext: ['text', 'font'],
    dial: ['measure'],
    meter: ['signal', 'min', 'max'],
    gmeter: [],
    tiles: ['tiles'],
    revarc: ['center', 'r', 'start', 'sweep'],
    ribbon: ['curve', 'span'],
    deco: [],
    nav: [],
};
const CLASSES = ['ambient', 'content', 'overlay', 'alert'];

/**
 * What would hide the Waze map in its window: cluster-render draws the map just under the host connection's lowest
 * layer over the window, so a solid layer of that connection under the backdrop covers it (Veloce 1.29.0 and Fiamma
 * 1.31.0: a black window on the car). kit/tools/build.py refuses to build such a layout.
 */
function mapCovers(widgets) {
    const out = [];
    widgets.filter((w) => w.holeWhen === 'mapUp' && Array.isArray(w.hole)).forEach((w) => {
        const h = w.hole;
        widgets.forEach((v) => {
            if (v !== w && v.type === 'fill' && !v.hole && (v.conn || 0) === (w.conn || 0) && (v.z || 0) < (w.z || 0)
                && v.x < h[0] + h[2] && v.x + v.w > h[0] && v.y < h[1] + h[3] && v.y + v.h > h[1]) {
                out.push(v.id + ': would cover the map in "' + w.id + '"\'s window, give it another "conn"');
            }
        });
    });
    return out;
}

class Layouts {
    /** size: the target's [w, h] (800x480 HUD, 1920x720 cluster); widgets must fit on it. */
    constructor(dataDir, log, size) {
        this.size = size || [800, 480];
        this.dir = path.join(dataDir, 'layouts');
        this.log = log;
        this.changeListeners = [];
        this._watch();
    }

    /** The layout called `name`, checked; throws with the reason when it can't be used. */
    load(name) {
        if (!/^[a-z0-9_-]+$/i.test(String(name))) throw new Error('bad layout name "' + name + '"');
        const own = path.join(this.dir, name + '.json');
        let raw;
        if (fs.existsSync(own)) {
            try {
                raw = JSON.parse(fs.readFileSync(own, 'utf8'));
            } catch (e) {
                throw new Error('layouts/' + name + '.json is not valid JSON (' + e.message + ')');
            }
        } else {
            raw = data.json('layouts/' + name + '.json');
            if (!raw || !Object.keys(raw).length) throw new Error('there is no layout "' + name + '"');
        }
        this._validate(raw, name);
        // Warn (never refuse) about widgets the driver cannot see: under the hood, under BMW's
        // gear box or belt light on the cluster, outside the windshield window on the HUD.
        const target = this.size[0] === 1920 ? 'panel' : 'hud';
        // once per warning per run: layouts are loaded again and again (previews, the page), and repeating the same
        // lines rotated the app's log away in seconds on the car (Nov 10 2026)
        if (!this._warned) this._warned = new Set();
        visible.check(raw.widgets, target).concat(mapCovers(raw.widgets)).forEach((w) => {
            const line = 'layout "' + name + '": ' + w;
            if (this._warned.has(line)) return;
            this._warned.add(line);
            this.log.warn(line);
        });
        return raw;
    }

    _validate(p, name) {
        const bad = (why) => { throw new Error('layout "' + name + '": ' + why); };
        if (!p || typeof p !== 'object') bad('not an object');
        if (p.schemaVersion !== 2) bad('schemaVersion must be 2 (got ' + p.schemaVersion + ')');
        if (!Array.isArray(p.widgets)) bad('missing widgets array');
        if (p.slots !== undefined) {
            if (!Array.isArray(p.slots)) bad('"slots" must be a list');
            p.slots.forEach((sl, i) => {
                if (!sl || !sl.id) bad('slots[' + i + '] has no id');
                if (!sensors.get(sl.default)) bad('slot "' + sl.id + '": default "' + sl.default + '" is not a sensor (shared/sensors.js)');
            });
        }
        const ids = {};
        p.widgets.forEach((w, i) => {
            const at = 'widgets[' + i + '] ("' + w.id + '")';
            if (!w.id) bad('widgets[' + i + '] has no id');
            if (ids[w.id]) bad('two widgets are called "' + w.id + '"');
            ids[w.id] = true;
            if (!TYPES[w.type]) bad(at + ' has unknown type "' + w.type + '"');
            ['x', 'y', 'w', 'h'].forEach((k) => { if (typeof w[k] !== 'number' || w[k] < 0) bad(at + ' needs a number ' + k); });
            if (w.x + w.w > this.size[0] || w.y + w.h > this.size[1]) bad(at + ' runs off the ' + this.size[0] + 'x' + this.size[1] + ' display');
            if (w.class && CLASSES.indexOf(w.class) < 0) bad(at + ' has unknown class "' + w.class + '"');
            if (w.exclusive) bad(at + ' sets exclusive, which would hide everything under it (the CarPlay / Android Auto map too)');
            if (w.conn !== undefined && !(Number.isInteger(w.conn) && w.conn >= 0 && w.conn <= 3)) bad(at + ' "conn" must be 0..3 (the connection to cluster-render)');
            if (w.toggle !== undefined && !/^!?[a-zA-Z0-9_]+(=[a-zA-Z0-9_]+)?(&!?[a-zA-Z0-9_]+(=[a-zA-Z0-9_]+)?)*$/.test(String(w.toggle))) bad(at + ' has a bad toggle "' + w.toggle + '"');
            if (w.hole !== undefined && !(Array.isArray(w.hole) && w.hole.length === 4 && w.hole.every((n) => typeof n === 'number'))) bad(at + ' "hole" must be [x, y, w, h]');
            TYPES[w.type].forEach((k) => { if (w[k] === undefined) bad(at + ' (' + w.type + ') needs "' + k + '"'); });
        });
    }

    /** cb() after <data>/layouts/ changes on disk. */
    onChange(cb) { this.changeListeners.push(cb); }

    _watch() {
        try { fs.mkdirSync(this.dir); } catch (e) { /* there already, or the data folder is read-only */ }
        try {
            fs.watch(this.dir, { persistent: false }, () => {
                // debounce: an rsync push touches several files in quick succession
                clearTimeout(this._timer);
                this._timer = setTimeout(() => {
                    this.log.info('layouts/ changed on disk, reloading');
                    this.changeListeners.forEach((cb) => { try { cb(); } catch (e) { this.log.warn('layouts listener: ' + e); } });
                }, 300);
            });
        } catch (e) {
            this.log.warn('layouts: cannot watch ' + this.dir + ' (' + e.message + '); a pushed layout shows after an app restart');
        }
    }
}

module.exports = Layouts;
