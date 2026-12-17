'use strict';
/**
 * Weather: live weather on the iDrive 7 center screen, and a home-screen widget.
 *
 * Pages: Now (conditions, the next 3 hours' rain, any warning), Hourly (24 hours), 8 days, Alerts (the US National
 * Weather Service's active warnings for the place) and Place (where the weather is for: the internet connection's
 * location or a ZIP code). The data comes over the Store's internet uplink (net.js); wx.js fetches, caches and
 * refreshes it every 15 minutes while the app runs, and again when the page opens on an old forecast.
 *
 * The car's own outside temperature (EnvironmentalInformation.ExteriorTemperature) shows beside the forecast's.
 */
const mgu = require('./kit/mgu');
const G = require('./kit/gauges');
const { Canvas, withAlpha } = require('./kit/canvas');
const { Net } = require('./net');
const wx = require('./wx');
const { icon, RAIN, SUN } = require('./icons');

const W = 1600, H = 520;
const TABS = ['Now', 'Hourly', '8 days', 'Alerts', 'Place'];
const SEV_COLOR = { Extreme: '#d0021b', Severe: '#ff3b30', Moderate: '#ff9500', Minor: '#ffcc00', Unknown: '#ff9500' };
const isNum = (v) => typeof v === 'number' && isFinite(v);

mgu.run({
    async start(ctx) {
        const { ui, settings, log } = ctx;
        const weather = new wx.Weather({ net: new Net(ctx.dataDir, log), log, settings, dataDir: ctx.dataDir });

        // the car's outside temperature: raw * 0.5 - 40 deg C, 255 = none (as shared/hud.js)
        let carTemp = null;
        ctx.signals.watch('de.bmw.infrastructure.EnvironmentalInformation', '1', {
            ExteriorTemperature: (v) => { const r = v && v.temperatureExterior; carTemp = isNum(r) && r !== 255 ? r * 0.5 - 40 : null; },
        }, log).catch((e) => log.warn('outside temperature: ' + e));

        let page = 0, alertSel = 0, draftZip = null;
        const U = () => wx.units(settings);
        const h24 = () => settings.get('clock') === '24h';
        const deg = (c, u) => (isNum(c) ? Math.round(u.T(c)) + '°' : '--');

        /* ---------- text helpers ---------- */
        function wrap(cv, str, size, font, maxW) {
            const out = [];
            String(str || '').split('\n').forEach((para) => {
                const words = para.split(/\s+/).filter(Boolean);
                let line = '';
                words.forEach((w) => {
                    const tryL = line ? line + ' ' + w : w;
                    if (cv.textWidth(tryL, size, { font, literal: true }) <= maxW || !line) line = tryL;
                    else { out.push(line); line = w; }
                });
                out.push(line);
            });
            return out;
        }
        function ago() {
            const a = weather.age();
            if (a === null) return '';
            if (a < 1.5) return 'Updated just now';
            if (a < 90) return 'Updated ' + Math.round(a) + ' min ago';
            if (a < 48 * 60) return 'Updated ' + Math.round(a / 60) + ' h ago';
            return 'Updated ' + Math.round(a / 1440) + ' days ago';
        }
        function statusText() {
            const s = weather.status;
            if (s === 'updating') return 'Updating...';
            if (s === 'offline') return 'Offline: no internet (the Store\'s uplink: phone hotspot, Wi-Fi or USB)';
            if (s === 'ok' || s === 'saved' || s === 'starting') return '';
            return s;
        }
        /** The hourly index of the hour we are in (the forecast's own timeline). */
        function hourIndex(fc) {
            const now = Date.now() / 1000, ts = fc.hourly.time;
            let i = 0;
            while (i + 1 < ts.length && ts[i + 1] <= now) i++;
            return i;
        }
        function dayIndex(fc) {
            const now = Date.now() / 1000, ts = fc.daily.time;
            let i = 0;
            while (i + 1 < ts.length && ts[i + 1] <= now) i++;
            return i;
        }
        function alertWhen(a) {
            const fc = weather.fc, now = Date.now();
            if (!fc) return '';
            const at = (ms) => wx.dayText(fc, ms / 1000) + ' ' + wx.hourText(fc, ms / 1000, h24(), true);
            if (a.onset && a.onset > now) return 'from ' + at(a.onset) + (a.ends ? ' until ' + at(a.ends) : '');
            return a.ends ? 'until ' + at(a.ends) : '';
        }

        /** Rain in the next 3 hours (15-minute steps): a sentence. */
        function rainOutlook(fc, u) {
            const m = fc.minutely_15;
            if (!m || !m.time) return null;
            const now = Date.now() / 1000;
            const rows = m.time.map((t, i) => ({ t, p: m.precipitation[i] || 0, c: m.weather_code ? m.weather_code[i] : null })).filter((r) => r.t + 900 > now);
            if (!rows.length) return null;
            const wet = (r) => r.p >= 0.1;
            const what = (r) => (wx.code(r.c)[1] === 'snow' ? 'Snow' : 'Rain');
            let text;
            if (wet(rows[0])) {
                const dry = rows.findIndex((r) => !wet(r));
                text = dry < 0 ? what(rows[0]) + ' for at least the next ' + Math.round((rows[rows.length - 1].t + 900 - now) / 3600) + ' hours'
                    : what(rows[0]) + ' easing around ' + wx.hourText(fc, rows[dry].t, h24(), true);
            } else {
                const w = rows.find(wet);
                text = w ? what(w) + ' starting around ' + wx.hourText(fc, w.t, h24(), true) : 'No rain or snow in the next 3 hours';
            }
            return { rows, text, total: rows.reduce((a, r) => a + r.p, 0) };
        }

        /* ---------- Now ---------- */
        function drawNow(cv, t) {
            const fc = weather.fc, u = U(), place = weather.place;
            const pa = G.panel(cv, t, 24, 44, 620, 468, place ? place.name : 'Weather');
            if (!fc) {
                cv.text(weather.status === 'offline' ? 'No internet yet' : 'Getting the weather...', 48, 200, 32, t.text, { font: 'bold' });
                wrap(cv, statusText() || 'The weather comes over the Store\'s internet link: a phone hotspot, Wi-Fi or a USB modem.', 22, 'label', 560)
                    .forEach((ln, i) => cv.text(ln, 48, 250 + i * 30, 22, t.dim, { literal: true }));
                return;
            }
            const c = fc.current, cd = wx.code(c.weather_code), di = dayIndex(fc), d = fc.daily;
            icon(cv, cd[1], 150, 190, 190, c.is_day === 0);
            const tw = cv.text(String(Math.round(u.T(c.temperature_2m))), 280, 250, 150, t.text, { font: 'num', literal: true });
            cv.text(u.tU, 288 + tw, 160, 44, t.dim, { font: 'bold', literal: true });
            cv.text(cd[0], 48, 345, 36, t.text, { font: 'bold' });
            cv.text('Feels like ' + deg(c.apparent_temperature, u) + '   H ' + deg(d.temperature_2m_max[di], u) + '   L ' + deg(d.temperature_2m_min[di], u),
                48, 390, 26, t.dim, { font: 'bold', literal: true });
            const bottom = pa.y + pa.h - 22;
            const alerts = weather.alerts || [];
            if (alerts.length) {
                const a = alerts[0], col = SEV_COLOR[a.severity] || SEV_COLOR.Unknown;
                const by = bottom - 84;
                cv.roundRect(44, by, 580, 52, 10, withAlpha(col, 0.22));
                cv.fillRect(44, by, 6, 52, col);
                cv.text(a.event + (alerts.length > 1 ? '  +' + (alerts.length - 1) : ''), 64, by + 24, 22, '#ffffff', { font: 'bold', literal: true });
                cv.text(alertWhen(a), 64, by + 44, 18, t.dim, { literal: true });
                if (cv.own) cv.target(44, by, 580, 52, () => { page = 3; alertSel = 0; return render(); }, 'alertBanner');
            } else if (isNum(carTemp)) {
                cv.text('Car outside temperature  ' + deg(carTemp, u), 48, bottom - 30, 22, t.dim, { font: 'bold', literal: true });
            }
            cv.text(statusText() || ago(), 48, bottom, 18, weather.status === 'offline' ? t.warn : t.dim, { literal: true });

            // conditions
            const pb = G.panel(cv, t, 668, 44, 908, 232, 'Conditions');
            const sunrise = d.sunrise[di], sunset = d.sunset[di];
            const cells = [
                ['Wind', isNum(c.wind_speed_10m) ? Math.round(u.V(c.wind_speed_10m)) + ' ' + u.vU + ' ' + wx.compass(c.wind_direction_10m) : '--'],
                ['Gusts', isNum(c.wind_gusts_10m) ? Math.round(u.V(c.wind_gusts_10m)) + ' ' + u.vU : '--'],
                ['Humidity', isNum(c.relative_humidity_2m) ? c.relative_humidity_2m + ' %' : '--'],
                ['Dew point', deg(c.dew_point_2m, u)],
                ['UV index', isNum(c.uv_index) ? String(Math.round(c.uv_index)) + (isNum(d.uv_index_max[di]) ? '  (max ' + Math.round(d.uv_index_max[di]) + ')' : '') : '--'],
                ['Visibility', isNum(c.visibility) ? (u.D(c.visibility) >= 10 ? Math.round(u.D(c.visibility)) : u.D(c.visibility).toFixed(1)) + ' ' + u.dU : '--'],
                ['Pressure', isNum(c.pressure_msl) ? (u.prU === 'inHg' ? u.hPa(c.pressure_msl).toFixed(2) : Math.round(c.pressure_msl)) + ' ' + u.prU : '--'],
                [c.is_day === 0 || Date.now() / 1000 > sunset ? 'Sunrise' : 'Sunset',
                    c.is_day === 0 || Date.now() / 1000 > sunset ? wx.hourText(fc, Date.now() / 1000 > sunset && d.sunrise[di + 1] ? d.sunrise[di + 1] : sunrise, h24(), true)
                        : wx.hourText(fc, sunset, h24(), true)],
            ];
            cells.forEach((cell, i) => {
                const x = pb.x + 24 + (i % 4) * 222, y = pb.y + 104 + Math.floor(i / 4) * 78;
                cv.text(cell[0], x, y, 20, t.dim, { font: 'bold', spacing: 0.3 });
                cv.text(cell[1], x, y + 36, 28, t.text, { font: 'bold', literal: true });
            });

            // rain, next 3 hours
            const pc = G.panel(cv, t, 668, 300, 908, 212, 'Next 3 hours');
            const ro = rainOutlook(fc, u);
            if (!ro) { cv.text('No short-term rain forecast here', pc.x + 24, pc.y + 110, 24, t.dim); return; }
            cv.text(ro.text, pc.x + 24, pc.y + 86, 24, ro.total > 0 ? RAIN : t.text, { font: 'bold', literal: true });
            const bx = pc.x + 24, bw = pc.w - 48, base = pc.y + pc.h - 46, maxH = pc.h - 150, n = ro.rows.length, gap = 6;
            const cw = (bw - gap * (n - 1)) / n, top = Math.max(1, ...ro.rows.map((r) => r.p));
            ro.rows.forEach((r, i) => {
                const x = bx + i * (cw + gap), h = r.p > 0 ? Math.max(4, (r.p / top) * maxH) : 2;
                cv.roundRect(x, base - h, cw, h, Math.min(4, h / 2), r.p > 0 ? RAIN : withAlpha('#ffffff', 0.15));
                if (i % 4 === 0) cv.text(i === 0 ? 'Now' : wx.hourText(fc, r.t, h24(), true), x, base + 26, 18, t.dim, { literal: true });
            });
        }

        /* ---------- Hourly ---------- */
        function drawHourly(cv, t) {
            const fc = weather.fc, u = U();
            const p = G.panel(cv, t, 24, 44, 1552, 468, 'Next 24 hours');
            if (!fc) { cv.text('No forecast yet', 48, 200, 28, t.dim); return; }
            const h = fc.hourly, i0 = hourIndex(fc), n = Math.min(24, h.time.length - i0);
            const x0 = p.x + 24, cw = (p.w - 48) / n;
            const temps = [];
            for (let k = 0; k < n; k++) temps.push(h.temperature_2m[i0 + k]);
            const lo = Math.min(...temps), hi = Math.max(...temps), span = Math.max(3, hi - lo);
            const ty0 = p.y + 196, ty1 = p.y + 296;              // the temperature curve's top and bottom
            const Y = (c) => ty1 - ((c - lo) / span) * (ty1 - ty0);
            const pts = [];
            const pBase = p.y + p.h - 60, pMax = 84;
            for (let k = 0; k < n; k++) {
                const i = i0 + k, cx = x0 + cw * (k + 0.5), ts = h.time[i];
                const lt = wx.local(fc, ts), midnight = lt.getUTCHours() === 0;
                if (midnight && k) {
                    cv.fillRect(x0 + cw * k, p.y + 64, 1, p.h - 80, withAlpha('#ffffff', 0.25));
                    cv.text(wx.dayText(fc, ts), x0 + cw * k + 8, p.y + 78, 18, t.accent2, { font: 'bold', spacing: 0.3 });
                }
                cv.text(k === 0 ? 'Now' : wx.hourText(fc, ts, h24()).replace(' ', ''), cx, p.y + 104, 19, k === 0 ? t.text : t.dim, { align: 'center', font: 'bold', literal: true });
                icon(cv, wx.code(h.weather_code[i])[1], cx, p.y + 144, Math.min(54, cw * 0.86), h.is_day[i] === 0);
                pts.push([cx, Y(h.temperature_2m[i])]);
                const pp = h.precipitation_probability[i];
                if (isNum(pp)) {
                    const bh = Math.max(2, (pp / 100) * pMax);
                    cv.roundRect(cx - cw * 0.3, pBase - bh, cw * 0.6, bh, 3, pp >= 20 ? withAlpha(RAIN, 0.35 + 0.65 * pp / 100) : withAlpha('#ffffff', 0.15));
                    cv.text(pp + '%', cx, pBase + 24, 17, pp >= 20 ? RAIN : t.dim, { align: 'center', literal: true });
                }
                cv.text(isNum(h.wind_speed_10m[i]) ? String(Math.round(u.V(h.wind_speed_10m[i]))) : '', cx, pBase + 48, 17, t.dim, { align: 'center', literal: true });
            }
            cv.fillUnder(pts, ty1 + 14, withAlpha(SUN, 0.10));
            cv.polyline(pts, 3, SUN);
            pts.forEach((q, k) => {
                cv.circle(q[0], q[1], 4, '#ffffff');
                cv.text(deg(temps[k], u), q[0], q[1] - 12, 20, t.text, { align: 'center', font: 'bold', literal: true });
            });
            cv.text('Rain', p.x + p.w - 24, pBase - pMax - 8, 17, t.dim, { align: 'right', font: 'bold' });
            cv.text(u.vU, p.x + 18, pBase + 48, 15, t.dim, { literal: true });
        }

        /* ---------- 8 days ---------- */
        function drawDays(cv, t) {
            const fc = weather.fc, u = U();
            const p = G.panel(cv, t, 24, 44, 1552, 468, '8 days');
            if (!fc) { cv.text('No forecast yet', 48, 200, 28, t.dim); return; }
            const d = fc.daily, di = dayIndex(fc), n = Math.min(8, d.time.length - di);
            const lo = Math.min(...d.temperature_2m_min.slice(di, di + n)), hi = Math.max(...d.temperature_2m_max.slice(di, di + n));
            const rh = (p.h - 80) / n, bx0 = p.x + 720, bx1 = p.x + 1060;
            const X = (c) => bx0 + ((c - lo) / Math.max(1, hi - lo)) * (bx1 - bx0);
            cv.text('Rain', p.x + 330, p.y + 52, 17, t.dim, { font: 'bold', align: 'center' });
            cv.text('Wind', p.x + p.w - 24, p.y + 52, 17, t.dim, { font: 'bold', align: 'right' });
            for (let k = 0; k < n; k++) {
                const i = di + k, y = p.y + 72 + k * rh, cy = y + rh / 2, base = cy + 9;
                if (k) cv.fillRect(p.x + 24, y, p.w - 48, 1, withAlpha('#ffffff', 0.1));
                cv.text(k === 0 ? 'Today' : wx.dayText(fc, d.time[i], true), p.x + 24, base, 24, k === 0 ? t.text : t.text, { font: 'bold' });
                icon(cv, wx.code(d.weather_code[i])[1], p.x + 260, cy, Math.min(56, rh * 1.05), false);
                const pp = d.precipitation_probability_max[i];
                const snow = d.snowfall_sum[i], rain = d.precipitation_sum[i];
                cv.text(isNum(pp) ? pp + '%' : '', p.x + 330, base - 6, 20, pp >= 20 ? RAIN : t.dim, { align: 'center', font: 'bold', literal: true });
                const amt = snow > 0.2 ? u.S(snow).toFixed(1) + ' ' + u.sU + ' snow' : rain > 0.2 ? u.P(rain).toFixed(u.pU === 'in' ? 2 : 1) + ' ' + u.pU : '';
                if (amt) cv.text(amt, p.x + 330, base + 14, 15, t.dim, { align: 'center', literal: true });
                cv.text(wx.code(d.weather_code[i])[0], p.x + 400, base, 22, t.dim, { literal: true });
                // range bar: this day's low to high on the week's scale, now's temperature on today's
                const lo1 = d.temperature_2m_min[i], hi1 = d.temperature_2m_max[i];
                cv.text(deg(lo1, u), bx0 - 18, base, 24, t.dim, { align: 'right', font: 'bold', literal: true });
                cv.roundRect(bx0, cy - 4, bx1 - bx0, 8, 4, withAlpha('#ffffff', 0.12));
                const xa = X(lo1), xb = Math.max(X(hi1), xa + 8);
                cv.rampRect(xa, cy - 4, xb - xa, 8, 4, ['#59b0ff', '#ffd23a', '#ff6a3d'], bx0, bx1 - bx0);
                if (k === 0 && fc.current) cv.circle(X(fc.current.temperature_2m), cy, 7, '#ffffff');
                cv.text(deg(hi1, u), bx1 + 18, base, 24, t.text, { font: 'bold', literal: true });
                const ws = d.wind_speed_10m_max[i], wg = d.wind_gusts_10m_max[i];
                cv.text(isNum(ws) ? Math.round(u.V(ws)) + (isNum(wg) ? '-' + Math.round(u.V(wg)) : '') + ' ' + u.vU : '', p.x + p.w - 24, base, 22, t.dim, { align: 'right', literal: true });
            }
        }

        /* ---------- Alerts ---------- */
        function drawAlerts(cv, t) {
            const p = G.panel(cv, t, 24, 44, 1552, 468, 'Weather alerts');
            const list = weather.alerts, place = weather.place;
            if (!list || !list.length) {
                cv.text(list ? 'No active weather alerts' + (place ? ' for ' + place.name : '') : 'No alerts here', 48, 160, 32, t.text, { font: 'bold', literal: true });
                cv.text(list ? 'From the US National Weather Service, checked with every update.' : 'Alerts come from the US National Weather Service: only for places in the US.', 48, 205, 22, t.dim);
                return;
            }
            alertSel = Math.min(alertSel, list.length - 1);
            const a = list[alertSel], col = SEV_COLOR[a.severity] || SEV_COLOR.Unknown;
            if (list.length > 1) G.button(cv, t, p.x + p.w - 24 - 230, p.y + 14, 230, 40, 'Next alert (' + (alertSel + 1) + '/' + list.length + ')', () => { alertSel = (alertSel + 1) % list.length; return render(); }, { key: 'nextAlert' });
            cv.roundRect(48, p.y + 70, 14, 46, 4, col);
            cv.text(a.event, 78, p.y + 104, 36, '#ffffff', { font: 'bold', literal: true });
            cv.text(a.severity + '  ·  ' + alertWhen(a), 78, p.y + 140, 22, col, { font: 'bold', literal: true });
            let y = p.y + 186;
            const maxY = p.y + p.h - 18, lines = [];
            wrap(cv, a.area, 20, 'label', 1480).slice(0, 2).forEach((ln) => lines.push([ln, t.dim, 20]));
            String(a.desc).replace(/\n\n+/g, '\n').split('\n').forEach((para) => wrap(cv, para.replace(/^\*\s*/, ''), 22, 'label', 1480).forEach((ln) => lines.push([ln, t.text, 22])));
            if (a.instr) wrap(cv, a.instr, 22, 'label', 1480).forEach((ln) => lines.push([ln, t.accent2, 22]));
            for (const [ln, c, s] of lines) {
                if (y > maxY) break;
                cv.text(ln, 48, y, s, c, { literal: true });
                y += s + 9;
            }
        }

        /* ---------- Place ---------- */
        function drawPlace(cv, t) {
            const place = weather.place, mode = settings.get('location') === 'zip' ? 'zip' : 'auto';
            const pa = G.panel(cv, t, 24, 44, 740, 468, 'Weather for');
            cv.text(place ? place.name : '--', 48, pa.y + 104, 36, t.text, { font: 'bold', literal: true });
            if (place) cv.text(Math.abs(place.lat).toFixed(2) + (place.lat >= 0 ? '° N  ' : '° S  ') + Math.abs(place.lon).toFixed(2) + (place.lon >= 0 ? '° E' : '° W'), 48, pa.y + 140, 22, t.dim, { literal: true });
            G.button(cv, t, 48, pa.y + 176, 330, 52, 'Internet location', () => { settings.set('location', 'auto'); return render(); }, { key: 'locAuto', primary: mode === 'auto' });
            G.button(cv, t, 394, pa.y + 176, 330, 52, 'ZIP code', () => { settings.set('location', 'zip'); return render(); }, { key: 'locZip', primary: mode === 'zip' });
            const note = mode === 'auto'
                ? 'Found from the internet connection\'s address, so city level: on a phone hotspot it is where the phone network comes out, which can be a city or two away. Set a ZIP code to pin it.'
                : 'The weather for the ZIP code on the right, wherever the car is. US ZIP codes only.';
            wrap(cv, note, 21, 'label', 670).forEach((ln, i) => cv.text(ln, 48, pa.y + 280 + i * 30, 21, t.dim, { literal: true }));
            cv.text('Weather: Open-Meteo.com (CC BY 4.0).  Alerts: US National Weather Service.', 48, pa.y + pa.h - 22, 16, t.dim, { literal: true });

            const pz = G.panel(cv, t, 788, 44, 788, 468, 'ZIP code');
            if (draftZip === null) draftZip = /^\d{5}$/.test(String(settings.get('zip') || '')) ? String(settings.get('zip')) : '00000';
            const digits = draftZip.split('');
            const dx0 = pz.x + 84, dw = 104, dy = pz.y + 118;
            digits.forEach((dg, i) => {
                const x = dx0 + i * (dw + 22);
                G.button(cv, t, x, dy, dw, 48, '+', () => { digits[i] = String((+digits[i] + 1) % 10); draftZip = digits.join(''); return render(); }, { key: 'zu' + i });
                cv.roundRect(x, dy + 60, dw, 112, 12, withAlpha('#ffffff', 0.08));
                cv.text(dg, x + dw / 2, dy + 150, 96, t.text, { font: 'num', align: 'center', literal: true });
                G.button(cv, t, x, dy + 184, dw, 48, '-', () => { digits[i] = String((+digits[i] + 9) % 10); draftZip = digits.join(''); return render(); }, { key: 'zd' + i });
            });
            const saved = String(settings.get('zip') || '');
            const using = saved === draftZip && mode === 'zip', blank = draftZip === '00000';
            G.button(cv, t, dx0, pz.y + pz.h - 92, 4 * (dw + 22) + dw, 56, using ? 'Using ' + draftZip : blank ? 'Set the digits' : 'Use ZIP ' + draftZip,
                () => { settings.set('zip', draftZip); settings.set('location', 'zip'); return render(); }, { key: 'useZip', primary: true, busy: using || blank });
            if (!cv.own) cv.text('Set the ZIP code with the full-screen layout (Settings, Screen layout).', pz.x + 24, pz.y + pz.h - 30, 18, t.dim);
        }

        /* ---------- frame ---------- */
        async function render() {
            const t = ctx.theme(), cv = ctx.canvas(W, H).clear(t.bg);
            [drawNow, drawHourly, drawDays, drawAlerts, drawPlace][page](cv, t);
            const n = (weather.alerts || []).length;
            const tabs = TABS.map((x, i) => (i === 3 && n ? 'Alerts (' + n + ')' : x));
            G.frame(cv, t, tabs, page, [weather.status === 'updating' && { text: 'UPDATING' }, weather.status === 'offline' && { text: 'OFFLINE' }]);
            await ui.image('MAIN_GFX', cv);
        }

        ui.onClick('BTN_PAGE', () => { page = (page + 1) % TABS.length; return render(); });
        ui.onClick('BTN_REFRESH', () => { weather.refresh('button'); return render(); });
        ctx.onTab((i) => { if (i !== page) { page = i; return render(); } return null; });
        ui.onVisible((name, on) => { if (name === 'MAIN' && on) weather.maybeRefresh(10 * 60 * 1000, 'page opened'); });
        weather.onChange(() => render().catch(() => {}));

        /* ---------- home-screen widget ---------- */
        const wcan = {}, wtext = {};
        /** canvas.js at k x the widget's layout px: the same calls as the page's recorder. */
        function scaled(w, h, k) {
            const c = new Canvas(Math.round(w * k), Math.round(h * k));
            const P = (v) => v * k;
            return {
                canvas: c, w, h, pxRows: k,
                clear(col) { c.clear(col); return this; },
                circle(x, y, r, col) { c.circle(P(x), P(y), P(r), col); return this; },
                line(a, b, x, y, wd, col) { c.line(P(a), P(b), P(x), P(y), P(wd), col); return this; },
                quad(pts, col) { c.quad(pts.map((q) => [P(q[0]), P(q[1])]), col); return this; },
                roundRect(x, y, ww, hh, r, col) { c.roundRect(P(x), P(y), P(ww), P(hh), P(r), col); return this; },
                fillRect(x, y, ww, hh, col) { c.fillRect(P(x), P(y), P(ww), P(hh), col); return this; },
                text(s, x, y, size, col, o) { return c.text(s, P(x), P(y), P(size), col, o) / k; },
                textWidth(s, size, o) { return c.textWidth(s, P(size), o) / k; },
            };
        }
        function widgetCells(inst) {
            const fc = weather.fc, u = U(), on = !inst.big;
            const c = fc && fc.current, di = fc ? dayIndex(fc) : 0;
            const cells = {
                Title: [on ? 'Weather' : '', 'Text'],
                TextRecordings: [on && c ? deg(c.temperature_2m, u) + u.tU.slice(1) + '  ' + wx.code(c.weather_code)[0] : on ? 'No weather yet' : '', 'Text'],
                TextCam: [on && fc ? 'H ' + deg(fc.daily.temperature_2m_max[di], u) + '  L ' + deg(fc.daily.temperature_2m_min[di], u) : '', 'Text'],
                TimeElapsed: [on && weather.place ? weather.place.name : '', 'Text'],
                TimeRemaining: [on && weather.alerts && weather.alerts.length ? weather.alerts[0].event : '', 'Text'],
            };
            const prev = wtext[inst.spawnId] || (wtext[inst.spawnId] = {});
            Object.keys(cells).forEach((k) => {
                const v = JSON.stringify(cells[k][0]);
                if (prev[k] === v) return;
                prev[k] = v;
                ctx.widget.set(inst.spawnId, k, cells[k][0], cells[k][1]);
            });
        }
        function renderWidget(inst) {
            if (inst) widgetCells(inst);
            const sw = ctx.spec.startWidget || {}, size = sw.size || [384, 256], w = size[0], h = size[1], key = w + 'x' + h;
            const cv = (wcan[key] = wcan[key] || scaled(w, h, sw.scale || 1)).clear([0, 0, 0, 0]);
            drawWidget(cv, ctx.theme(), w, h, sw.safe || [0.09, 0.17]);
            return cv.canvas;
        }
        function drawWidget(cv, t, w, h, safe) {
            const fc = weather.fc, u = U();
            const x0 = Math.round(w * safe[0]) + 6, x1 = w - Math.round(w * safe[0]) - 6, y0 = Math.round(h * safe[1]), y1 = h - Math.round(h * safe[1]);
            if (!fc) {
                cv.text('Weather', x0, y0 + 40, 24, t.text, { font: 'bold' });
                cv.text(weather.status === 'offline' ? 'No internet yet' : 'Getting the weather...', x0, y0 + 74, 18, t.dim);
                return;
            }
            const c = fc.current, cd = wx.code(c.weather_code), di = dayIndex(fc);
            icon(cv, cd[1], x0 + 50, y0 + 58, 96, c.is_day === 0);
            const tw = cv.text(String(Math.round(u.T(c.temperature_2m))), x0 + 112, y0 + 90, 64, t.text, { font: 'num', literal: true });
            cv.text(u.tU, x0 + 116 + tw, y0 + 52, 20, t.dim, { font: 'bold', literal: true });
            cv.text(cd[0], x1, y0 + 46, 20, t.text, { font: 'bold', align: 'right' });
            cv.text('H ' + deg(fc.daily.temperature_2m_max[di], u) + '  L ' + deg(fc.daily.temperature_2m_min[di], u), x1, y0 + 74, 18, t.dim, { font: 'bold', align: 'right', literal: true });
            const alerts = weather.alerts || [];
            if (alerts.length) {
                const col = SEV_COLOR[alerts[0].severity] || SEV_COLOR.Unknown;
                cv.roundRect(x0, y1 - 36, x1 - x0, 30, 6, withAlpha(col, 0.3));
                cv.text(alerts[0].event, x0 + 10, y1 - 15, 16, '#ffffff', { font: 'bold', literal: true });
            } else {
                const ro = rainOutlook(fc, u);
                cv.text(ro ? ro.text : (weather.place ? weather.place.name : ''), x0, y1 - 14, 16, ro && ro.total > 0 ? RAIN : t.dim, { font: 'bold', literal: true });
            }
            cv.text(weather.place ? weather.place.name : '', x0, y1 - 46, 16, t.dim, { literal: true });
        }
        if (ctx.widget) {
            ctx.widget.loop(1, renderWidget);
            ctx.widget.onChange((why) => { if (why === 'resized' || why === 'placed') Object.keys(wtext).forEach((k) => delete wtext[k]); });
        }

        // bench only: WEATHER_WIDGET_SHOT=<file.png> writes the big widget's picture once a forecast is in
        if (process.env.WEATHER_WIDGET_SHOT) weather.onChange(() => {
            if (weather.fc && weather.status === 'ok') try { require('fs').writeFileSync(process.env.WEATHER_WIDGET_SHOT, renderWidget(null).png()); } catch (e) { log.warn('widget shot: ' + e); }
        });
        weather.start();
        ctx.loop('MAIN', 4, render);
        render().then(() => log.info('first frame done')).catch((e) => log.warn('first render: ' + e));
        process.on('exit', () => weather.stop());
    },
});
