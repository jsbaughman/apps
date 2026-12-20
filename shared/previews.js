'use strict';
/**
 * previews.js - the theme pictures the settings page shows (page.js). Made on the bench by
 * tools/previews.py into hud/previews/<layout>.json ({ big, small }: w, h, z = base64 of the deflated
 * RGBA rows, f: how they were filtered, hud_data.js pixels), packed with the rest of hud/ by the build. Each one is inflated on first use and handed to
 * the kit as a pixel image (record.js setImage): the renderer gets it once as a pixmap (renderd.js).
 * A file without "small" (Cluster Themes Pro since 1.25.0, for the car's disk allowance) gets it made from "big" here,
 * SMALL_W wide, each pixel the average of the big one's pixels it covers.
 */
const data = require('./hud_data');
const rec = require('./kit/record');

const BASE = 0x48500000;            // our image ids ('HP' + n): clear of the kit's own
const cache = Object.create(null);
let next = 0;
const SMALL_W = 280;                // the panel's small pictures (tools/previews.py: 280 x 105 from 616 x 231)

/** RGBA px (w x h) scaled down to W x H by area: each new pixel the average of the old ones under it. */
function shrink(px, w, h, W, H) {
    const out = Buffer.alloc(W * H * 4), sx = w / W, sy = h / H;
    for (let Y = 0; Y < H; Y++) {
        const y0 = Y * sy, y1 = y0 + sy;
        for (let X = 0; X < W; X++) {
            const x0 = X * sx, x1 = x0 + sx;
            let r = 0, g = 0, b = 0, a = 0, n = 0;
            for (let y = Math.floor(y0); y < Math.min(h, Math.ceil(y1)); y++) {
                const fy = Math.min(y + 1, y1) - Math.max(y, y0);
                for (let x = Math.floor(x0); x < Math.min(w, Math.ceil(x1)); x++) {
                    const f = fy * (Math.min(x + 1, x1) - Math.max(x, x0)), i = (y * w + x) * 4;
                    r += px[i] * f; g += px[i + 1] * f; b += px[i + 2] * f; a += px[i + 3] * f; n += f;
                }
            }
            const o = (Y * W + X) * 4;
            out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(b / n); out[o + 3] = Math.round(a / n);
        }
    }
    return out;
}

/** { id, w, h } of layout `name`'s picture ('big' or 'small'), or null when there is none. */
function get(name, size) {
    const key = name + ':' + size;
    if (cache[key] !== undefined) return cache[key];
    let out = null;
    try {
        const all = data.json('previews/' + name + '.json') || {};
        let p = all[size], px = null;
        if (p && p.z) px = data.pixels(p);
        else if (size === 'small' && all.big && all.big.z) {
            // no small picture stored: the big one scaled down
            const b = all.big, bp = data.pixels(b);
            if (bp.length === b.w * b.h * 4) {
                const H = Math.round(SMALL_W * b.h / b.w);
                p = { w: SMALL_W, h: H };
                px = shrink(bp, b.w, b.h, SMALL_W, H);
            }
        }
        if (px && px.length === p.w * p.h * 4) {
            const id = BASE + next++;
            rec.setImage(id, p.w, p.h, px);
            out = { id, w: p.w, h: p.h };
        }
    } catch (e) { out = null; }
    cache[key] = out;
    return out;
}

module.exports = { get };
