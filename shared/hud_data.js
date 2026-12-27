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
 */
const path = require('path');
const zlib = require('zlib');

const data = require('./kit/pack').open(path.join(__dirname, 'hud'));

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
