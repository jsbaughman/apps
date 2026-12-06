'use strict';
/**
 * Cluster Themes: redraws the iDrive 7 instrument cluster (the 1920x720 "panel" target) through cluster-render.
 *
 * The center screen is the app's own page (shared/page.js, a canvas screen): the themes with their
 * pictures, which drive mode shows which, and the settings. Each choice is saved in the app's data/settings.json
 * by the kit; the shared engine (hud.js) listens and redraws at once. It keeps running after the page is
 * closed (OAP apps stay up in the background), so the page is only needed for changes. The kit's own
 * settings list stays one tap away (the bar's All settings).
 */
const mgu = require('./kit/mgu');
const HudApp = require('./hud');
const Page = require('./page');

const fs = require('fs');
const path = require('path');

/**
 * One drawing on the cluster at a time (autostart, 0.22.0): each process that starts the drawing writes its pid to
 * data/running.json; an older one that sees a newer pid there stops drawing and stays idle (it never exits on its own:
 * an unexpected exit counts as a crash on the car). Covers the head unit starting a second copy when the app is opened
 * from the menu while the power-up copy still runs.
 */
function claimCluster(ctx, hud) {
    const file = path.join(ctx.dataDir, 'running.json');
    try { fs.writeFileSync(file, JSON.stringify({ pid: process.pid, at: Date.now() })); } catch (e) { ctx.log.warn('running.json: ' + e); return; }
    const t = setInterval(() => {
        try {
            const o = JSON.parse(fs.readFileSync(file, 'utf8'));
            if (o && o.pid && o.pid !== process.pid) {
                ctx.log.info('a newer copy of the app (pid ' + o.pid + ') draws the cluster now: this one stops drawing');
                clearInterval(t);
                try { hud.stop(); } catch (e) { /* stopping anyway */ }
            }
        } catch (e) { /* no file for a moment: next time */ }
    }, 2000);
}

/** The cluster drawing: made and started once per process, whether the app started with its page or without. */
function startHud(ctx) {
    try {
        const hud = new HudApp(ctx);
        hud.start();
        claimCluster(ctx, hud);
        process.on('exit', () => { try { hud.stop(); } catch (e) { /* exiting anyway */ } });
        return hud;
    } catch (e) {
        // nothing drawn, but stay up: an exit here would count as a crash on the car
        ctx.log.error('Cluster failed to start: ' + (e && e.stack || e));
        return null;
    }
}

mgu.run({
    // app.json "autostart": the head unit starts the app at power-up without its page; the cluster is drawn from then on
    // (0.22.0). The same runs when the app is opened from the menu; start() then puts the page on that drawing.
    background(bg) {
        return startHud(bg);
    },
    start(ctx) {
        const hud = ctx.background || startHud(ctx);
        if (!hud) return;
        new Page(ctx, hud, {
            title: ctx.spec.title, what: 'cluster',
            look: { name: 'Themes', style: 'hero', tags: { apex: 'needle dash · G-meter', veloce: 'arc · hex', circuit: 'three dials · red band', aero: 'rev rail · navy', vetro: 'dial under glass · floor', hexa: 'glass arc · hex floor', giallo: 'hooded dial · two pods', rosso: 'gear dial · red carbon', viaggio: 'full map · turn card', notte: 'chrome dial · map · music', pista: 'rev band · shift lights' } },
            tabs: ['look', 'map', 'alerts', 'gmeter', 'settings'],
            smartTemps: false,    // no theme here hides temperatures (smart_temps.js works on readout slots only)
            // the Settings tab lists only the settings of the theme on the cluster (shared/page.js); not listed: all themes
            settingThemes: {
                leftTop: ['apex', 'circuit', 'aero'], leftBottom: ['apex', 'circuit', 'aero'],
                circuitColor: ['circuit'], circuitMap: ['circuit'], gialloFace: ['giallo'], gialloRight: ['giallo'], gialloLeft: ['giallo'], rossoBg: ['rosso'], viaggioFace: ['viaggio'], gialloBg: ['giallo'], vetroDial: ['vetro'], vetroRev: ['vetro'], vetroRight: ['vetro'], vetroBright: ['vetro'], vetroHv: ['vetro', 'hexa', 'giallo'], vetroPeak: ['vetro', 'aero'], aeroBackdrop: ['aero'], apexBackdrop: ['apex'], gearStyle: ['apex', 'veloce'], tachSpeed: ['apex'], dialGlow: ['apex'], leftStyle: ['apex'],
                gaugeFill: ['apex'], rightPanel: ['apex'], cameraNotch: ['apex', 'circuit', 'vetro'], vetroCamTach: ['apex', 'circuit', 'vetro'],
                clock: ['apex', 'veloce', 'aero', 'giallo', 'rosso', 'viaggio', 'notte'], timeZone: ['apex', 'veloce', 'aero', 'giallo', 'rosso', 'viaggio', 'notte'],   // the themes with their own clock
            },   // no theme here has shift lights: Alerts shows the warnings alone
            settings: ['units', 'tempUnits', 'pressureUnits', 'clock', 'timeZone', 'showBoost', 'shiftLight', 'redline', 'shiftBefore', 'coldGuard', 'nightDim', 'backdrops', 'circuitColor', 'circuitMap', 'gialloFace', 'gialloRight', 'gialloLeft', 'gialloBg', 'rossoBg', 'viaggioFace', 'vetroDial', 'vetroRev', 'vetroRight', 'vetroBright', 'vetroPeak', 'vetroHv', 'aeroBackdrop', 'apexBackdrop', 'tachResponse', 'gearStyle', 'gearSource', 'tachSpeed', 'readingsCheck', 'dialGlow', 'leftStyle', 'leftTop', 'leftBottom', 'gaugeFill', 'rightPanel', 'cameraNotch', 'vetroCamTach', 'keepStrip', 'holiday', 'demo'],
            // the drive mode check's candidates this app's app.json listens to (issue #8; shared/hud.js modeDiagLines)
            modeCheck: ['HMI', 'MDrive', 'Engine', 'Sport2'],
        }).start();
    },
});
