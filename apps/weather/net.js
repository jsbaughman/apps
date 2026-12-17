'use strict';
/**
 * net.js - HTTPS GET of JSON from the head unit, through the Store's internet uplink (mgu-uplink).
 *
 * The head unit's own resolver and default route don't reach the internet. mgu-uplink routes an app's uid out
 * through the phone / Wi-Fi / LTE link when its package.json says "mguInternet": true (app.json "internet": true,
 * kit/tools/build.py), and writes the link's lease for it: data/uplink.json (and /run/mgu-uplink/lease.json for
 * everyone) = { interface, ip, prefix, router, dns: [...], dnsSource?, updated }, present only while online
 * (robertnisipeanu/mgu-store native/mgu-uplink/README.md). So names are resolved here with the lease's DNS servers,
 * and the socket is bound to the lease's address (the uplink's route when the car's own network overlaps it).
 * No lease file (the bench, a desktop): Node's own lookup and route.
 *
 * Plain Node 8 (the car's 8.16.2): no fetch, no AbortController.
 */
const fs = require('fs');
const dns = require('dns');
const path = require('path');
const https = require('https');
const zlib = require('zlib');

const MAX_BYTES = 2 * 1024 * 1024;

class Net {
    constructor(dataDir, log) {
        this.files = [path.join(dataDir || '.', 'uplink.json'), '/run/mgu-uplink/lease.json'];
        this.log = log;
        this.leaseKey = null;
        this.resolver = null;
    }

    /** The uplink's lease, or null (offline, or no mgu-uplink: then Node's own network). */
    lease() {
        for (const f of this.files) {
            try {
                const l = JSON.parse(fs.readFileSync(f, 'utf8'));
                if (l && l.ip) return l;
            } catch (e) { /* not there */ }
        }
        return null;
    }

    /** Is there a lease file at all, or did the uplink never write one (no uplink installed)? */
    uplinkInstalled() {
        try { return fs.existsSync('/run/mgu-uplink') || fs.existsSync('/var/opt/mgu-uplink'); } catch (e) { return false; }
    }

    _lookup(lease) {
        if (!lease || !Array.isArray(lease.dns) || !lease.dns.length) return undefined;
        const key = lease.dns.join(',');
        if (key !== this.leaseKey) {
            this.leaseKey = key;
            this.resolver = new dns.Resolver();
            try { this.resolver.setServers(lease.dns); } catch (e) { this.log.warn('net: dns servers ' + key + ': ' + e); }
        }
        const r = this.resolver;
        // net.connect's lookup: (host, options, cb(err, address, family)); newer Node asks for all: [{ address, family }]
        return (host, opts, cb) => {
            if (typeof opts === 'function') { cb = opts; opts = {}; }
            r.resolve4(host, (err, list) => {
                if (err || !list || !list.length) return cb(err || new Error('no address for ' + host));
                if (opts && opts.all) return cb(null, list.map((a) => ({ address: a, family: 4 })));
                cb(null, list[0], 4);
            });
        };
    }

    /**
     * GET url, parse JSON. Resolves { status, json } (status 200..299) or rejects with an Error whose .status is the
     * HTTP status where there was one. headers: extra request headers.
     */
    getJson(url, headers, timeoutMs) {
        const lease = this.lease();
        const u = new (require('url').URL)(url);
        const opts = {
            protocol: u.protocol, hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: 'GET',
            headers: Object.assign({ 'Accept': 'application/json', 'Accept-Encoding': 'gzip', 'User-Agent': 'idrive7-weather/1.0' }, headers || {}),
        };
        const lookup = this._lookup(lease);
        if (lookup) opts.lookup = lookup;
        if (lease && lease.ip) opts.localAddress = lease.ip;
        return new Promise((resolve, reject) => {
            let done = false;
            const finish = (err, v) => { if (done) return; done = true; clearTimeout(timer); if (err) reject(err); else resolve(v); };
            const req = https.request(opts, (res) => {
                let stream = res;
                if (/gzip/i.test(res.headers['content-encoding'] || '')) { stream = res.pipe(zlib.createGunzip()); stream.on('error', (e) => finish(e)); }
                const parts = []; let n = 0;
                stream.on('data', (b) => { n += b.length; if (n > MAX_BYTES) { req.abort(); finish(new Error('reply too big')); } else parts.push(b); });
                stream.on('end', () => {
                    const body = Buffer.concat(parts).toString('utf8');
                    if (res.statusCode < 200 || res.statusCode > 299) {
                        const e = new Error('HTTP ' + res.statusCode + ' from ' + u.hostname); e.status = res.statusCode; return finish(e);
                    }
                    try { finish(null, { status: res.statusCode, json: JSON.parse(body) }); } catch (e) { finish(new Error('bad JSON from ' + u.hostname)); }
                });
            });
            req.on('error', (e) => finish(e));
            const timer = setTimeout(() => { req.abort(); finish(new Error('timed out: ' + u.hostname)); }, timeoutMs || 15000);
            req.end();
        });
    }
}

module.exports = { Net };
