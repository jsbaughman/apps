'use strict';
/**
 * icons.js - weather symbols drawn from shapes (no pictures to ship or keep in memory): sun, moon, cloud, rain,
 * snow, fog, lightning. Works on the kit's recorder (the page, GPU path) and on canvas.js (the home-screen widget):
 * circle, line, quad, roundRect only.
 *
 *   icon(cv, kind, cx, cy, s, night)   kind: wx.code(c)[1]; s: the symbol's width in px; centred on (cx, cy)
 */
const SUN = '#ffc53d', SUN_RAY = '#ffb21f', MOON = '#e8ecf5';
const CLOUD = '#e4e9f1', CLOUD_DARK = '#9ba6b6', CLOUD_STORM = '#6f7a8b';
const RAIN = '#59b0ff', SNOW = '#ffffff', BOLT = '#ffd23a', FOG = '#b9c2cf';

function sun(cv, cx, cy, s) {
    for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, c = Math.cos(a), d = Math.sin(a);
        cv.line(cx + c * s * 0.3, cy + d * s * 0.3, cx + c * s * 0.42, cy + d * s * 0.42, s * 0.055, SUN_RAY);
    }
    cv.circle(cx, cy, s * 0.22, SUN);
}

/**
 * Crescent: the outer disc less a disc moved up and right. On the page's recorder: thin trapezoids (each running a
 * little into the next, so their anti-aliased edges leave no seams). On canvas.js (cv.pxRows = device px per layout
 * px, the widget): one fillRect per device pixel row, whose ends canvas.js anti-aliases cleanly.
 */
function moon(cv, cx, cy, s) {
    const R = s * 0.26, ix = cx + R * 0.48, iy = cy - R * 0.36, r = R * 0.86;
    const span = (y) => {
        const dy = y - cy, wo = Math.sqrt(Math.max(0, R * R - dy * dy)), xl = cx - wo, di = y - iy;
        let xr = cx + wo;
        if (Math.abs(di) < r) xr = Math.min(xr, Math.max(xl, ix - Math.sqrt(r * r - di * di)));
        return [xl, xr];
    };
    if (cv.pxRows) {
        const k = cv.pxRows;
        for (let Y = Math.floor((cy - R) * k); Y < Math.ceil((cy + R) * k); Y++) {
            const y = (Y + 0.5) / k;
            if (Math.abs(y - cy) >= R) continue;
            const [xl, xr] = span(y);
            if (xr > xl) cv.fillRect(xl, Y / k, xr - xl, 1 / k, MOON);
        }
        return;
    }
    const n = Math.max(16, Math.round(R / 1.5));
    let prev = null;
    for (let k = 0; k <= n; k++) {
        const y = cy - R + (2 * R * k) / n, cur = span(y).concat([y]);
        if (prev && (prev[1] > prev[0] || cur[1] > cur[0])) cv.quad([[prev[0], prev[2]], [prev[1], prev[2]], [cur[1], cur[2] + 0.8], [cur[0], cur[2] + 0.8]], MOON);
        prev = cur;
    }
}

function cloud(cv, cx, cy, s, c) {
    cv.circle(cx - s * 0.17, cy + s * 0.02, s * 0.15, c);
    cv.circle(cx + s * 0.02, cy - s * 0.07, s * 0.21, c);
    cv.circle(cx + s * 0.2, cy + s * 0.04, s * 0.14, c);
    cv.roundRect(cx - s * 0.34, cy + s * 0.0, s * 0.69, s * 0.18, s * 0.09, c);
}

function drops(cv, cx, cy, s, n, thin) {
    const w = thin ? s * 0.032 : s * 0.048, len = thin ? s * 0.09 : s * 0.15;
    for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * s * 0.17;
        cv.line(x + s * 0.03, cy, x - s * 0.03, cy + len, w, RAIN);
    }
}

function flakes(cv, cx, cy, s, n) {
    for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * s * 0.17, y = cy + (i % 2) * s * 0.08 + s * 0.03;
        cv.circle(x, y, s * 0.04, SNOW);
    }
}

function bolt(cv, cx, cy, s) {
    // two convex halves of a zig-zag bolt
    cv.quad([[cx + s * 0.04, cy], [cx + s * 0.13, cy], [cx + s * 0.04, cy + s * 0.12], [cx - s * 0.07, cy + s * 0.12]], BOLT);
    cv.quad([[cx - s * 0.01, cy + s * 0.11], [cx + s * 0.1, cy + s * 0.11], [cx - s * 0.06, cy + s * 0.3], [cx - s * 0.02, cy + s * 0.15]], BOLT);
}

function icon(cv, kind, cx, cy, s, night) {
    const lamp = (x, y, k) => (night ? moon(cv, x, y, s * k) : sun(cv, x, y, s * k));
    switch (kind) {
    case 'clear': lamp(cx, cy, 1.05); return;
    case 'partly':
        lamp(cx - s * 0.13, cy - s * 0.12, 0.8);
        cloud(cv, cx + s * 0.06, cy + s * 0.06, s * 0.9, CLOUD);
        return;
    case 'cloudy':
        cloud(cv, cx + s * 0.12, cy - s * 0.1, s * 0.62, CLOUD_DARK);
        cloud(cv, cx - s * 0.02, cy + s * 0.04, s * 0.92, CLOUD);
        return;
    case 'fog':
        cloud(cv, cx, cy - s * 0.12, s * 0.8, CLOUD_DARK);
        [0.1, 0.2, 0.3].forEach((k, i) => cv.roundRect(cx - s * (0.36 - i * 0.04), cy + s * k, s * (0.72 - i * 0.12), s * 0.05, s * 0.025, FOG));
        return;
    case 'showers':
        lamp(cx - s * 0.15, cy - s * 0.2, 0.7);
        cloud(cv, cx + s * 0.05, cy - s * 0.06, s * 0.88, CLOUD);
        drops(cv, cx + s * 0.05, cy + s * 0.18, s, 2);
        return;
    case 'drizzle':
        cloud(cv, cx, cy - s * 0.12, s * 0.92, CLOUD);
        drops(cv, cx, cy + s * 0.14, s, 3, true);
        return;
    case 'rain':
        cloud(cv, cx, cy - s * 0.12, s * 0.92, CLOUD_DARK);
        drops(cv, cx, cy + s * 0.12, s, 3);
        return;
    case 'freezing':
        cloud(cv, cx, cy - s * 0.12, s * 0.92, CLOUD_DARK);
        drops(cv, cx - s * 0.085, cy + s * 0.12, s, 2);
        flakes(cv, cx + s * 0.17, cy + s * 0.12, s, 1);
        return;
    case 'snow':
        cloud(cv, cx, cy - s * 0.12, s * 0.92, CLOUD);
        flakes(cv, cx, cy + s * 0.12, s, 3);
        return;
    case 'thunder':
        cloud(cv, cx, cy - s * 0.14, s * 0.92, CLOUD_STORM);
        bolt(cv, cx, cy + s * 0.06, s);
        drops(cv, cx - s * 0.2, cy + s * 0.1, s, 1);
        drops(cv, cx + s * 0.22, cy + s * 0.1, s, 1);
        return;
    default:
        cloud(cv, cx, cy, s, CLOUD);
    }
}

module.exports = { icon, RAIN, SUN };
