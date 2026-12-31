'use strict';
/**
 * The app's data folder hud/ (fonts, built-in layouts). The kit's build packs it into
 * hud.pack next to this file; kit/pack.js reads the pack, or the plain folder when there
 * is none (running from apps/ on the Mac). json(rel) returns {} for a missing file.
 *
 * pixels(p): the rows of a stored picture (hud/pics, hud/previews: { w, h, z[, f] }, z = base64 of the deflated
 * bytes). f says how they are stored, always lossless, to keep the app under the car's disk allowance:
 *   none      the rows as they are, RGBA or one byte a pixel
 *   "left"    each byte less the same byte of the pixel to its left (1.13.1)
 *   "pal"     RGBA as a colour table of n colours, about a third smaller than "left" and quicker to undo (1.33.12):
 *             a code byte a pixel, then the second bytes, then the table (n reds, greens, blues, alphas, each less the
 *             one before). With M = the fewest pages that hold every colour, codes under 256 - M are colours by
 *             themselves; a code from there on is a page of 256 colours, picked by the page's next second byte (a
 *             page's second bytes sit together, in the pixels' order).
 * alpha(font): a stored font's atlas, one byte a pixel: "alphaZ" (base64 of the deflated bytes, 1.33.12) or "alpha"
 * (base64 of the bytes themselves).
 * Both kinds are written by the Pro app's tools/pic_filter.py.
 *
 * Theme packs: an app may keep some of its themes' files outside its package, whose size the car limits, in packs: tools
 * of plain files the Store lays in /var/opt/<pack id>/current/hud/. The app's own theme_packs.js lists them,
 * [{ id, title, version, themes: [layout, ...] }]; a file the app doesn't have itself is read from the pack that has it.
 * packOf(theme) is the pack a theme is in, or null; missing(theme) is that pack while it can't be used: not there, older
 * than "version", or of another major version. An app without theme_packs.js has none of this.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const store = require('./kit/pack'), own = store.open(path.join(__dirname, 'hud'));
let PACKS = [];
try { PACKS = require('./theme_packs'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
const RECHECK_MS = 2000;            // a pack that isn't there is looked for again after this long (the page asks every frame)

/** Where pack `id` lies: HUD_PACKS_DIR/<id> on the bench, on the car the version in use (not its link, so an update
 *  while we run doesn't mix two versions' files: the Store keeps the one before). */
function packDir(id) {
    return process.env.HUD_PACKS_DIR ? path.join(process.env.HUD_PACKS_DIR, id) : fs.realpathSync('/var/opt/' + id + '/current');
}

function usable(have, need) {
    const h = String(have).split('.').map(Number), n = need.split('.').map(Number);
    return h.length === 3 && h[0] === n[0] && (h[1] > n[1] || (h[1] === n[1] && h[2] >= n[2]));
}

/** The files of pack p, or null while it can't be used. */
function files(p) {
    if (p.files && fs.existsSync(p.dir)) return p.files;
    p.files = null;
    if (p.looked && Date.now() - p.looked < RECHECK_MS) return null;
    p.looked = Date.now();
    try {
        p.dir = packDir(p.id);
        const c = JSON.parse(fs.readFileSync(path.join(p.dir, 'component.json'), 'utf8'));
        if (c.id === p.id && usable(c.version, p.version)) p.files = store.open(path.join(p.dir, 'hud'));
    } catch (e) { /* not installed */ }
    return p.files;
}

const data = {
    json(rel) {
        if (!PACKS.length || own.has(rel)) return own.json(rel);
        for (const p of PACKS) {
            const f = files(p);
            if (f && f.has(rel)) return f.json(rel);
        }
        return {};
    },
    packOf: (theme) => PACKS.find((p) => p.themes.indexOf(theme) >= 0) || null,
    missing(theme) { const p = data.packOf(theme); return p && !files(p) ? p : null; },
};

function fromPalette(raw, count, n) {
    const pages = Math.max(0, Math.ceil((n - 256) / 255)), single = 256 - pages, tab = raw.length - 4 * n;
    // the colours as RGBA words in the machine's own byte order (they are only copied)
    const rgba = new Uint8Array(4 * n), colours = new Uint32Array(rgba.buffer);
    for (let c = 0; c < 4; c++) {
        for (let i = 0, v = 0; i < n; i++) { v = (v + raw[tab + c * n + i]) & 255; rgba[4 * i + c] = v; }
    }
    // where each page's second bytes start
    const uses = new Uint32Array(256), next = new Uint32Array(256);
    for (let i = 0; i < count; i++) uses[raw[i]]++;
    for (let p = single, o = count; p < 256; p++) { next[p] = o; o += uses[p]; }
    const out = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
        const k = raw[i];
        out[i] = colours[k < single ? k : single + ((k - single) << 8) + raw[next[k]++]];
    }
    return Buffer.from(out.buffer);
}

data.pixels = function (p) {
    const px = zlib.inflateSync(Buffer.from(p.z, 'base64'));
    if (p.f === 'pal') return fromPalette(px, p.w * p.h, p.n);
    if (p.f === 'left') {
        const bpp = Math.round(px.length / (p.w * p.h)) || 1, row = p.w * bpp;
        for (let o = 0; o + row <= px.length; o += row) {
            for (let i = o + bpp, e = o + row; i < e; i++) px[i] = px[i] + px[i - bpp];
        }
    }
    return px;
};
data.alpha = function (font) {
    return font.alphaZ ? zlib.inflateSync(Buffer.from(font.alphaZ, 'base64')) : Buffer.from(font.alpha, 'base64');
};
module.exports = data;
