'use strict';
/**
 * wx.js - where the car is, its weather and the weather service's warnings, kept fresh and cached.
 *
 * Location (setting "location"):
 *   auto  by the internet connection's address (GeoJS, then ipapi.co as a fallback): city level, and on a phone's
 *         hotspot it is where the carrier's network comes out, which can be a city or two away. Asked again every
 *         LOC_MS, so a long drive moves it along.
 *   zip   a US ZIP code typed on the Place tab (Zippopotam.us, then Open-Meteo's geocoder).
 * The car's own GPS position isn't in any SOME/IP signal the Store's apps know of (Dec 2026).
 *
 * Weather: Open-Meteo (no key): current conditions, 15-minute rain for the next 3 hours, 48 hours, 8 days.
 * Warnings: the US National Weather Service's active alerts for the point (api.weather.gov); none elsewhere.
 * Everything is fetched in metric and converted when drawn, so a units change needs no new fetch.
 *
 * The last forecast and place are saved in data/weather.json and shown at once on the next start, marked with
 * their age, until a new one comes.
 */
const fs = require('fs');
const path = require('path');

const REFRESH_MS = 15 * 60 * 1000;      // forecast
const LOC_MS = 30 * 60 * 1000;          // auto location
const RETRY_MS = [30e3, 60e3, 120e3, 300e3];

const CURRENT = 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,visibility,dew_point_2m';
const HOURLY = 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,is_day,wind_speed_10m,wind_gusts_10m';
const DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,snowfall_sum,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max';

const round = (v, n) => Math.round(v * Math.pow(10, n)) / Math.pow(10, n);

class Weather {
    constructor(opts) {
        this.net = opts.net; this.log = opts.log; this.settings = opts.settings;
        this.file = path.join(opts.dataDir, 'weather.json');
        this.fixture = process.env.WEATHER_FIXTURE || null;      // bench: a saved Open-Meteo reply, no network
        this.place = null;          // { lat, lon, name, src: 'auto'|'zip', zip?, at }
        this.fc = null;             // Open-Meteo reply + { at }
        this.alerts = null;         // [{ event, severity, headline, area, ends, desc, instr }] + at, or null (not asked)
        this.status = 'starting';   // short line for the page: 'updating', 'offline', error text
        this.busy = false;
        this.fails = 0;
        this.timer = null;
        this.listeners = [];
        try {
            const m = JSON.parse(fs.readFileSync(this.file, 'utf8'));
            if (m.place && typeof m.place.lat === 'number') this.place = m.place;
            if (m.fc && m.fc.current) this.fc = m.fc;
            if (Array.isArray(m.alerts)) this.alerts = m.alerts;
            if (this.fc) this.status = 'saved';
        } catch (e) { /* first start */ }
        if (this.settings.onChange) this.settings.onChange((key) => {
            if (key === 'location' || key === 'zip') { this.place = null; this.refresh('location changed'); }
        });
    }

    onChange(fn) { this.listeners.push(fn); }
    _changed() { this.listeners.forEach((fn) => { try { fn(); } catch (e) { this.log.error(e); } }); }
    _save() {
        try { fs.writeFileSync(this.file, JSON.stringify({ place: this.place, fc: this.fc, alerts: this.alerts })); } catch (e) { this.log.warn('weather save: ' + e); }
    }

    start() { this.refresh('start'); }
    stop() { if (this.timer) clearTimeout(this.timer); this.timer = null; }

    /** Minutes since the forecast was fetched (null: none yet). */
    age() { return this.fc ? (Date.now() - this.fc.at) / 60000 : null; }
    /** Fetch now unless one is under way or the forecast is younger than minMs. */
    maybeRefresh(minMs, why) { if (!this.busy && (!this.fc || Date.now() - this.fc.at > minMs)) this.refresh(why); }

    _schedule(ms) {
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => { this.timer = null; this.refresh('timer'); }, ms);
    }

    async refresh(why) {
        if (this.busy) { this.again = why; return; }      // the place changed while fetching: once more after
        this.busy = true; this.again = null; this.status = 'updating'; this._changed();
        try {
            await this._locate();
            await this._forecast();
            await this._alerts();
            this.fails = 0; this.status = 'ok';
            this._save();
            this.log.info('weather (' + why + '): ' + this.place.name + ', ' + this.fc.current.temperature_2m + ' C, code ' + this.fc.current.weather_code + (this.alerts && this.alerts.length ? ', ' + this.alerts.length + ' alert(s)' : ''));
            this._schedule(REFRESH_MS);
        } catch (e) {
            const msg = String(e && e.message || e);
            this.status = /EHOSTUNREACH|ENETUNREACH|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|timed out|ESERVFAIL|ECONNRESET/.test(msg) ? 'offline' : msg;
            this.log.warn('weather (' + why + '): ' + msg);
            this._schedule(RETRY_MS[Math.min(this.fails++, RETRY_MS.length - 1)]);
        }
        this.busy = false;
        this._changed();
        if (this.again) this.refresh(this.again);
    }

    async _locate() {
        if (this.fixture) {
            if (!this.place) this.place = { lat: 41.88, lon: -87.63, name: 'Chicago, IL', src: 'auto', at: Date.now() };
            return;
        }
        const mode = this.settings.get('location') === 'zip' ? 'zip' : 'auto';
        const zip = String(this.settings.get('zip') || '');
        if (mode === 'zip') {
            if (!/^\d{5}$/.test(zip)) throw new Error('set a ZIP code on the Place tab');
            if (this.place && this.place.src === 'zip' && this.place.zip === zip) return;
            this.place = await this._zip(zip);
            return;
        }
        if (this.place && this.place.src === 'auto' && Date.now() - this.place.at < LOC_MS) return;
        try {
            this.place = await this._ipLocate();
        } catch (e) {
            if (this.place) { this.log.warn('location: ' + e + ' (keeping ' + this.place.name + ')'); return; }
            throw e;
        }
    }

    async _ipLocate() {
        try {
            const j = (await this.net.getJson('https://get.geojs.io/v1/ip/geo.json')).json;
            const lat = parseFloat(j.latitude), lon = parseFloat(j.longitude);
            if (!isFinite(lat) || !isFinite(lon)) throw new Error('GeoJS: no position');
            return { lat: round(lat, 3), lon: round(lon, 3), name: placeName(j.city, j.region_code || j.region, j.country_code), cc: j.country_code, src: 'auto', at: Date.now() };
        } catch (e) {
            this.log.warn('location: GeoJS: ' + e + ', trying ipapi.co');
            const j = (await this.net.getJson('https://ipapi.co/json/')).json;
            if (!isFinite(j.latitude) || !isFinite(j.longitude)) throw new Error('no location from the internet address');
            return { lat: round(j.latitude, 3), lon: round(j.longitude, 3), name: placeName(j.city, j.region_code || j.region, j.country_code), cc: j.country_code, src: 'auto', at: Date.now() };
        }
    }

    async _zip(zip) {
        try {
            const j = (await this.net.getJson('https://api.zippopotam.us/us/' + zip)).json;
            const p = j.places && j.places[0];
            if (!p) throw new Error('unknown ZIP');
            return { lat: round(parseFloat(p.latitude), 3), lon: round(parseFloat(p.longitude), 3), name: placeName(p['place name'], p['state abbreviation'], 'US'), cc: 'US', src: 'zip', zip, at: Date.now() };
        } catch (e) {
            if (e && e.status === 404) throw new Error('ZIP ' + zip + ' not found');
            this.log.warn('location: Zippopotam: ' + e + ', trying Open-Meteo');
            const j = (await this.net.getJson('https://geocoding-api.open-meteo.com/v1/search?count=1&countryCode=US&name=' + zip)).json;
            const p = j.results && j.results[0];
            if (!p) throw new Error('ZIP ' + zip + ' not found');
            return { lat: round(p.latitude, 3), lon: round(p.longitude, 3), name: placeName(p.name, p.admin1, 'US'), cc: 'US', src: 'zip', zip, at: Date.now() };
        }
    }

    async _forecast() {
        let j;
        if (this.fixture) j = JSON.parse(fs.readFileSync(this.fixture, 'utf8'));
        else {
            const p = this.place;
            j = (await this.net.getJson('https://api.open-meteo.com/v1/forecast?latitude=' + p.lat + '&longitude=' + p.lon +
                '&current=' + CURRENT + '&minutely_15=precipitation,weather_code&forecast_minutely_15=12&hourly=' + HOURLY +
                '&forecast_hours=48&daily=' + DAILY + '&forecast_days=8&timezone=auto&timeformat=unixtime')).json;
        }
        if (!j || !j.current || !j.hourly || !j.daily) throw new Error('no forecast in the reply');
        j.at = Date.now();
        this.fc = j;
    }

    /** NWS alerts in the US only; elsewhere none (null = not asked). A failure keeps the last list. */
    async _alerts() {
        const p = this.place;
        if (this.fixture) { this.alerts = fixtureAlerts(); return; }
        if (!p || (p.cc && p.cc !== 'US')) { this.alerts = null; return; }
        try {
            const j = (await this.net.getJson('https://api.weather.gov/alerts/active?point=' + p.lat + ',' + p.lon,
                { 'Accept': 'application/geo+json', 'User-Agent': 'idrive7-weather/1.0 (iDrive 7 head unit app)' })).json;
            const now = Date.now();
            this.alerts = (j.features || []).map((f) => f.properties || {}).filter((a) => a.status !== 'Test' && a.messageType !== 'Cancel')
                .filter((a) => !a.ends || Date.parse(a.ends) > now || !a.expires || Date.parse(a.expires) > now)
                .map((a) => ({
                    event: a.event || 'Weather alert', severity: a.severity || 'Unknown', headline: a.headline || '',
                    area: a.areaDesc || '', ends: Date.parse(a.ends || a.expires) || null, onset: Date.parse(a.onset || a.effective) || null,
                    desc: String(a.description || '').slice(0, 1500), instr: String(a.instruction || '').slice(0, 800),
                }))
                .sort((a, b) => SEV[b.severity] - SEV[a.severity]);
        } catch (e) {
            this.log.warn('alerts: ' + e);
        }
    }
}

const SEV = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 };

function placeName(city, region, cc) {
    const parts = [city, cc === 'US' ? region : (region || cc)].filter((x) => x && String(x).trim());
    return parts.length ? parts.join(', ') : 'Unknown place';
}

/** The bench's alert (WEATHER_FIXTURE): one, so the Alerts tab and the banner can be seen. */
function fixtureAlerts() {
    const now = Date.now();
    return [{
        event: 'Winter Weather Advisory', severity: 'Moderate', area: 'Cook; DuPage; Lake',
        headline: 'Winter Weather Advisory issued December 16 at 3:12PM CST until December 17 at 6:00PM CST by NWS Chicago IL',
        onset: now + 6 * 3600e3, ends: now + 20 * 3600e3,
        desc: '* WHAT...Snow expected. Total snow accumulations of 2 to 4 inches.\n\n* WHERE...Cook, DuPage and Lake Counties.\n\n* WHEN...From 6 AM to 6 PM CST Wednesday.\n\n* IMPACTS...Plan on slippery road conditions. The hazardous conditions could impact the Wednesday morning and evening commutes.',
        instr: 'Slow down and use caution while traveling. The latest road conditions can be obtained by calling 5 1 1.',
    }];
}

/* ---------------- WMO weather codes ---------------- */
// [text, icon kind]: clear, partly, cloudy, fog, drizzle, rain, freezing, snow, showers, snowshowers, thunder, hail
const CODES = {
    0: ['Clear', 'clear'], 1: ['Mostly clear', 'clear'], 2: ['Partly cloudy', 'partly'], 3: ['Cloudy', 'cloudy'],
    45: ['Fog', 'fog'], 48: ['Freezing fog', 'fog'],
    51: ['Light drizzle', 'drizzle'], 53: ['Drizzle', 'drizzle'], 55: ['Heavy drizzle', 'drizzle'],
    56: ['Freezing drizzle', 'freezing'], 57: ['Freezing drizzle', 'freezing'],
    61: ['Light rain', 'rain'], 63: ['Rain', 'rain'], 65: ['Heavy rain', 'rain'],
    66: ['Freezing rain', 'freezing'], 67: ['Freezing rain', 'freezing'],
    71: ['Light snow', 'snow'], 73: ['Snow', 'snow'], 75: ['Heavy snow', 'snow'], 77: ['Snow grains', 'snow'],
    80: ['Showers', 'showers'], 81: ['Showers', 'showers'], 82: ['Heavy showers', 'showers'],
    85: ['Snow showers', 'snow'], 86: ['Heavy snow showers', 'snow'],
    95: ['Thunderstorms', 'thunder'], 96: ['Storms, hail', 'thunder'], 99: ['Storms, hail', 'thunder'],
};
function code(c) { return CODES[c] || ['--', 'cloudy']; }

/* ---------------- units ---------------- */
function units(settings) {
    const u = settings.get('units');
    return {
        f: u === 'us', mph: u === 'us' || u === 'uk', inch: u === 'us',
        T: (c) => (u === 'us' ? c * 1.8 + 32 : c),
        tU: u === 'us' ? '°F' : '°C',
        V: (kmh) => (u === 'us' || u === 'uk' ? kmh / 1.609344 : kmh),
        vU: u === 'us' || u === 'uk' ? 'mph' : 'km/h',
        P: (mm) => (u === 'us' ? mm / 25.4 : mm),
        pU: u === 'us' ? 'in' : 'mm',
        S: (cm) => (u === 'us' ? cm / 2.54 : cm),
        sU: u === 'us' ? 'in' : 'cm',
        D: (m) => (u === 'us' || u === 'uk' ? m / 1609.344 : m / 1000),
        dU: u === 'us' || u === 'uk' ? 'mi' : 'km',
        hPa: (p) => (u === 'us' ? p * 0.02953 : p),
        prU: u === 'us' ? 'inHg' : 'hPa',
    };
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const compass = (deg) => COMPASS[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];

/* ---------------- time at the place (Open-Meteo's utc_offset_seconds) ---------------- */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function local(fc, unixS) { return new Date((unixS + (fc.utc_offset_seconds || 0)) * 1000); }
function hourText(fc, unixS, h24, withMin) {
    const d = local(fc, unixS), h = d.getUTCHours(), m = d.getUTCMinutes();
    const mm = withMin ? ':' + String(m).padStart(2, '0') : '';
    if (h24) return String(h).padStart(2, '0') + (withMin ? mm : ':00');
    return ((h + 11) % 12 + 1) + mm + (h < 12 ? ' am' : ' pm');
}
function dayText(fc, unixS, long) { const d = local(fc, unixS).getUTCDay(); return (long ? DAYS_LONG : DAYS)[d]; }

module.exports = { Weather, code, units, compass, hourText, dayText, local, SEV };
