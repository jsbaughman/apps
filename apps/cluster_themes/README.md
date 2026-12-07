# Cluster Themes

<img src="icon.png" width="72" align="left" alt="Cluster Themes icon">

Redraws the whole instrument cluster in a theme of your choice. Open **Cluster Themes** from the apps menu on the center screen: its own page has the themes with pictures, the readouts, the badge, the Waze map, warnings and settings.

<p align="center"><img src="../../docs/images/cluster-apex.png" width="900" alt="Apex"></p>

<p align="center"><img src="../../docs/images/cluster-veloce.png" width="900" alt="Veloce"></p>

<p align="center"><img src="../../docs/images/page-cluster-themes.png" width="900" alt="The Cluster Themes page on the center screen"></p>

## Themes

Every theme fills the cluster and shows its own clock, range and outside temperature along the bottom, in the theme's style. BMW's gear and drive programme block at the bottom right (x 1214 to 1525) stays uncovered: when a theme covers any of it, BMW draws black boxes over the theme (issue #5; the wider gap since 0.29.2 is the whole block on the M3 / M4, after jsalicru's fork). Every theme shows the drive mode (Comfort, Sport and so on) next to the gear. On M cars and some others, like the G22 4 Series, BMW still draws two boxes; turn on Leave BMW's bottom strip clear and the theme ends just above BMW's strip, which then shows BMW's own clock, range and outside temperature.

### Apex

A needle dash in a mid-engine supercar style, on a carbon backdrop with a muted red glow at the sides.

- **Middle:** a round rev counter, 0 to 8000 rpm, its band lit grey up to the revs, amber from 6500 rpm and red from 7000, with a red needle. The gear is a hollow red italic in the middle with the drive mode under it; the speed sits in the open quarter at the bottom right, in a bold italic with its unit.
- **Left:** boost (0 to 40 psi, red from 30) and oil temperature, each a value over a line bar with a marker, its range and a red end zone.
- **Right:** a G-meter under a Performance heading, with the side and fore-aft g under it.
- **Background** (Settings): the red glow at the sides (default), or carbon twill lit from the tach out to the sides, with a deeper drop shadow round the tach.
- **Tach response** (Settings): Predictive (default), Quick, Instant, or Smooth like BMW's own tach. Predictive: the car sends the revs about 10 times a second, and between readings the needle carries on at the rate the last two showed (at most 120 ms and 500 rpm ahead), so it keeps up with the engine instead of trailing a reading behind.
- **Left side** (Settings): Bars (default), or Gauges: the heading and value on one row over a slanted gauge with a tick scale and a red needle; Gauge fill makes it striped (default) or solid.
- **Gear** (Settings): the gear outlined (default) or solid, in red.
- **Gear display** (Settings): from the gearbox (BMW's signal, default), or Quick: worked out from speed and revs once the app has learnt your gears over a few minutes of driving, so it changes the moment you shift.
- **Speed in the tach** (Settings, on by default): turn it off to leave the open quarter of the tach empty.
- **Readings check** (Settings, off by default): the status line on the app's page shows how many times a second the car sends rpm, speed, gear and boost, and where boost comes from.
- **Glow round the gear** (Settings, off by default): a soft red or white glow fading outward from the ring round the gear.
- **Bottom:** coolant and fuel as small bars, and under them the clock, range and outside temperature, with BMW's own gear letter.

Apex has no map window; with "Show Waze map inside the theme" on, Waze stays in its usual place. The layout is made by `tools/gen_apex.py`.

### Veloce

An Italian supercar style dash on a dark hex-cell backdrop.

- **Top:** a wide arc of rounded tiles, 0 to 8000 rpm, three to each thousand. The tiles light pale silver up to the revs, with a thin red needle across them at the exact rpm. From 7000 rpm the tiles are a muted red that glows when lit, and the arc's inner rail turns red.
- **Middle:** the gear big and hollow in red over a grey band, with the rpm in digits on the band and the drive mode beside the gear. The speed sits under it in a bold italic with its unit.
- **Sides:** four small scales stepped along the arc, each with its name and value above it, italic min / middle / max numbers and a red needle: oil temperature and boost on the left, fuel and coolant on the right. The car doesn't send oil pressure, so boost takes its place.
- **Bottom:** the clock, range and outside temperature, with BMW's own gear letter.

Veloce has no map window; with "Show Waze map inside the theme" on, Waze stays in its usual place. The layout is made by `tools/gen_veloce.py`.

### Vetro

An Italian GT style dash: a round dial under glass standing on a perforated metal floor, with blue glass panels round it.

- **Middle:** the rev counter, 0 at six o'clock clockwise to 8000 rpm at half past one, a ladder of ticks with a dot at each thousand, red from 7200; silver numbers in a wide squared face (Michroma, after Microgramma); a red needle with a glow and a centre cap; a raised metal bezel and a glass sheen. The speed and the gear (AUTO / MANUAL under it) sit in see-through navy boxes in its lower right. It flashes red at the shift point.
- **Rev display** (Settings): Needle (default), or Lit ladder: no needle, the tick ladder fills with the revs in a colour that climbs from cool white to amber and red, brightest at the value with a white tip and a glow inward; the unlit part dimmer, the whole lit ladder flashing red at the shift point, the speed and gear boxes' edges taking the colour at high revs, and a mark at the highest revs of each pull that fades out after a second. The ladder's red fades in from 6500 rpm, almost solid from 7000.
- **Dial colour** (Settings): Black (default), Red (white needle) or Yellow (dark numbers).
- **Left:** a borderless blue panel fading into the dial with four recessed bars: boost (intake with "Show boost" off), oil temperature, water temperature and oil pressure; the fuel cells and the range under it.
- **Right:** a glass panel with red lines, the drive mode, and the tyres: the car as a blue x-ray from above, each tyre's pressure and temperature in a box, its wheel green, or red under 33 psi.

- **Peak boost** (Settings, on by default, Vetro and Aero; on Aero a hollow orange pointer on the boost rail): an amber marker on the boost bar at the highest boost of the pull, with PEAK and its reading over the bar; it clears once boost has stayed under 3 psi for 4 seconds.
- **Right panel** (Settings): Tires (default), or Tuning: AFR with its target, HPFP (the fuel rail pressure), timing and knock retard. Read from the engine unit about 3 times a second while the panel shows (BMW identifiers from Live Data, standard OBD as the fallback; not yet checked on an S58: a value the car doesn't answer shows --).
- **Map:** with "Show Waze map inside the theme" on, Waze's map takes the left panel while it shows, fading into the dial; the gauges then move to the right panel, the car a bit smaller with boost (or intake) and oil temperature side by side under it.

With "Leave room for the driver camera" on, the rev counter is drawn lower and smaller (its top clear of the camera), as on Apex and Circuit. How small is set by "Tach size with driver camera (Vetro)": Large (86 % of the full dial, as before), Medium (81 %) or Small (76 %), for cars where the camera hides more of the top of the dial from the driver's seat. The layout is made by `tools/gen_vetro.py`.

### Hexa

A wide glass rev arc over a floor of raised hex tiles lit cyan, after a concept a driver brought (Nov 27 2026).

- **Rev arc:** 23 glass blocks from 0 to past 8, blue to white to orange and red, lit up to the revs, the last few blocks under the needle a little brighter; the needle is two red lines. The highest revs of a pull stay marked for about 2.5 seconds, then fade. The shift light turns every lit block red and makes the arc glow.
- **Middle:** the gear (hollow red), the speed and its unit in a black well under the arc, RPM x 1000 on the left.
- **Left:** boost, coolant, oil and intake temperature in glass panels round the arc's foot.
- **Right:** the drive mode, power and torque (with bars, % of the engine's peaks), fuel with its bar and the range.
- **Warnings:** a panel's frame turns amber, then red: coolant from 113 / 120 °C (235 / 248 °F), oil from 135 / 145 °C (275 / 293 °F), intake from 55 / 65 °C (131 / 149 °F), fuel under 12 / 6 %.
- **Map:** with "Show Waze map inside the theme" on, Waze's map shows in the well under the arc, the gear and speed over it (the glass plates and the line under the gear step aside for it).
- **HV battery** (the "HV battery gauge" setting, plug-in hybrids): a panel above boost with the battery's charge.
- **A / M** beside the gear: automatic or manual.

All the type is Saira Italic. The layout is made by `tools/gen_hexa.py`; the floor and panels are one shader (hfloor), the arc another (hdash), each well under the size that reset the cluster.

### Notte

A chrome-ringed rev counter between a map panel and a now playing panel, on deep navy with blue edge light (Dec 5 2026).

- **Rev counter:** a chrome bezel, full width across the top and thinner toward the foot, the ticks faintly mirrored in it; a charcoal scale band with a yellow zone to 7 and a red one to 8 (each with a glowing arc along the rim, 8 in red); a hub with its own chrome ring, "1/min x1000" curved in the dark gap round it. Inside: the speed, its unit, the gear in a box (P, R or N out of drive) and AUTO or MANUAL. The tach passes behind the bottom panel's border. At the shift light the scale band and the bezel's inner wall flash red; the red zone brightens as it counts in.
- **Header:** the drive mode on the left; the range and the clock on the right. Its blue-lit foot line sweeps up round the bezel.
- **Left panel:** with "Show Waze map inside the theme" on, Waze's map over the whole panel, faded in at its edges; the next turn's card over it while a route sends turns (Apple Maps over CarPlay, BMW's own navigation; Waze sends none). Without the map: oil, coolant, intake and outside temperatures.
- **Right panel:** now playing in dark glass: a tile with a note (the car sends no album art), the song, the artist and its progress.
- **Pods** (left and right edges): coolant and oil temperature scales, each a ribbon from blue (cold) to red (hot) with three ticks, in °F or °C as the readings show; a small white mark across the ribbon shows the reading.
- **Bottom:** the fuel (a slanted bar, white over blue), boost (intake with Show boost off) and oil pressure, each with a slim glowing bar and a white dot at the reading.

The numbers, speed and gear are Saira Italic at its widest, the pods and bottom gauges Saira Italic, the rest Barlow. The layout is made by `tools/gen_notte.py`; the backdrop, the rev counter, the needle and the bottom gauges are four shaders (nobase, notach, noneedle, nobars); the pods are a picture (hud/pics/notte_pod.json).

### Pista

A race-car style rev band with shift lights over a big speed, oil, coolant and boost bars on the left and the tyres on the right, on black with red-lit panels (Dec 6 2026).

- **Rev band:** blocks along a shallow arch from 0 to 8: blue-grey silver to 5, yellow to 6, red to 8. The blocks light up to the revs, to the pixel, under a white mark; past it the silver goes dark grey and the yellow and red stay showing, dimmer. A blue line glows along its left end and a red one along its right.
- **Shift lights** (over the band): three green at 3,500, 4,000 and 4,500 rpm, three yellow from 5,000, three red on to the shift point (Redline less Shift light before; lower while the oil is cold), the last at it; then all nine flash red.
- **Middle:** the speed and mph, the gear in a red-lit box (P, R or N out of drive), the outside temperature in the tab at the foot.
- **Left panel:** oil and coolant temperature and boost, each a slanted bar filled blue to the reading. Past its warning level (Alerts) the bar's track is dark red; a reading over it fills red from there and its number flashes red. Boost marks the pull's peak in orange.
- **Right panel:** the car from above with its four tyre pressures; each tyre and its lead line green, yellow when low (under 33 psi) or red when much lower. With "Show Waze map inside the theme" on, Waze's map takes the panel in Comfort (and Efficient); Sport and Sport+ keep the tyres (off by default).
- **Top:** the drive mode on the left beside two red slashes, the range on the right.

The numbers, speed and gear are Saira Italic at its widest (Notte's faces), the readings and labels Saira Italic, mph and RPM x1000 Barlow. The layout is made by `tools/gen_pista.py`; the still backdrop is four pictures (`tools/gen_pista_pics.py`, hud/pics/pista_*.json); the rev band and shift lights, the left bars and the tyres are three shaders (pitach, pibars, pityre).

### Viaggio

Waze's map over the whole cluster, with a small rev counter at the left (Dec 3 2026). Turn on "Show Waze map inside the theme" for the map.

- **Map:** from the middle of the rev counter to the middle of the gauge bar, the whole height, its sides fading into black, darker toward its edges so the gauges read over it (a step darker at night).
- **Rev counter:** in a smoked glass housing with a lit edge; the band in the "Tach colour (Viaggio)" setting's colour: Yellow (default), White, Silver, Red or Black, warmer and dimmer at night with night colours on. The speed and the gear (A / M beside it) inside it.
- **Turn card** (top right): the next turn's arrow, distance, street or lanes, and the turn after, while a route sends turns: Apple Maps over CarPlay (and BMW's own navigation). Waze over CarPlay sends the car no turns, so with Waze guiding there's no card. Its edge lights in the face's colour within 500 ft of the turn. The "navDirections" rules (no turn older than 3 s, never a guessed arrow) are Redline's.
- **Gauges** (bottom right, a glass bar): boost (intake with Show boost off), oil, coolant, range.
- **Without the map:** a dark backdrop, the speed big in the middle with the clock and the outside temperature under it, the gear big in the rev counter.

The layout is made by `tools/gen_viaggio.py`; the backdrop and the rev counter are two shaders (vibase, vitach), the turn picture is the "nav" widget.

### Rosso

A round rev counter with the gear in its middle, between two lens-shaped panels on red carbon (Dec 2 2026).

- **Rev counter:** fuel (left) and coolant (right) arcs inside it, the outside and oil temperatures at its foot, 0 to 8 round it (7 and 8 red). The revs are a glow from under its edge, round from 0; near the shift point its leading end runs white, and at the shift light the whole ring and both panels' outlines flash red. The arcs pulse when fuel is under 10 % or the coolant runs hot.
- **Gear:** white, with A or M beside it; on a change the old gear slides out (up on an upshift, down on a downshift) as the new one slides in.
- **Left panel:** the speed, its unit and the drive mode (red in Sport), now playing with the song's progress.
- **Right panel:** boost (coolant with Show boost off), oil temperature, oil pressure and intake, each with a slim bar and a white tick holding its peak for a few seconds; the range and the clock.
- **Background** ("Background (Rosso)"): red carbon (default), dark carbon or plain. The carbon brightens with the revs.

The type is Saira Italic (and Barlow for the artist). The layout is made by `tools/gen_rosso.py`; the backdrop, the rev counter and the gear are three shaders (robase, ropod, rogear; the gear drawn from the font's glyph atlas).

### Giallo

A hooded rev counter between two round pods, its face lit through like the classic yellow dials (Nov 29 2026).

- **Rev counter:** a coloured band (the "Tach colour" setting: Yellow, Red, Silver or Gunmetal) under a deep hood that catches its glow; black numbers, the redline's in red; thin white ticks every 100 rpm, a silver bar at each thousand, a red band past 7. The needle crosses the band over the numbers. The red band brightens as the shift point nears; at the shift light every tick turns red and the hood glows orange-red.
- **Middle:** RPM x1000, the drive mode, the speed in gold, its unit; the gear (A / M beside it) on a lit band; the clock and the outside temperature in the panel at the foot (the car doesn't report its odometer to apps).
- **Right pod** ("Right panel", Gauges by default): boost (with the pull's peak), oil temperature, coolant and oil pressure with slim bars, or the tyres: pressures and temperatures round the car, each wheel green, or red under 30 psi. The fuel and range at its foot.
- **Left pod:** now playing (the song, the artist, its progress), or Waze's map with "Show Waze map inside the theme" on. Album art isn't shown yet: a music tile stands in for it.
- **Left side** ("Left side", Round panel by default): Full left side drops the left pod and uses everything left of the tach for the map or now playing (a bigger cover tile, the song and its progress); the HV gauge stays over it.
- **Behind the needle:** the band goes a see-through black with the face's colour showing through, and the numbers the needle has passed turn white.
- **HV battery** (the "HV battery gauge" setting, plug-in hybrids): a vertical bar left of the left pod with the battery's charge (gold, amber under 20 %, red under 10 %), and the electric range under it. The range is the charge times what this car has used per % on electric power, learned as you drive (about 50 km / 31 mi on a full charge until it has learned).
- **Background** ("Background", Carbon by default): carbon under a spotlight, the spotlight alone, or plain.

The type is Michroma and Barlow. The layout is made by `tools/gen_giallo.py`; the backdrop, the face and the needle are three shaders (gibase, giface, gineedle).

## Starting with the car

Since 0.22.0 the app starts by itself when the head unit powers up (autostart), without its page, and draws the cluster from then on; opening it from the apps menu shows the page over that same drawing. If the head unit starts a second copy when the page is opened, the older one stops drawing (data/running.json) so the cluster is drawn once.

## Off and drive modes

- **Off (BMW's own cluster):** pick it as the theme and the app draws nothing, so BMW's cluster comes back.
- **Change with SPORT / COMFORT / ECO PRO** (on by default): the cluster follows the drive mode buttons, with a theme for each mode. Out of the box, every mode shows Apex; pick Off for a mode to get BMW's own cluster there. Until the car reports a mode, the plain theme setting is used.
- **M cars:** Efficient, Sport and Sport+ from M Setup switch the theme too.
- **Plug-in hybrids:** Sport and Sport Plus switch to your Sport theme; Hybrid, Electric and Battery Control count as Comfort, and Hybrid Eco Pro as Eco Pro.
- **With HUD Widgets:** on cluster-render 0.5.1 and newer, a cluster theme and a HUD layout show at the same time. On older cluster-render they share one screen slot and take turns: pick a theme while the HUD is on and the page asks whether to turn HUD Widgets off, and it asks the same the other way round.

## Settings

- **Theme**, and one per drive mode.
- **Readouts:** pick which car sensor each GT3, M, Track, Drag, Rally, Retro 80s or Dyno readout shows (speed, rpm, boost, temperatures, tyres, fuel, g, power and more). Plug-in hybrids can also show **Hybrid battery**, the high-voltage battery's charge in % (not yet checked on a hybrid).
- **Show Waze map inside the theme:** GT3, Sport and M open a window in the middle and Waze on Cluster draws its map in it, above BMW's own map view, so nothing shows twice. When the map goes away the theme fills back in. While it is on, Waze's map on the HUD is off. Needs robertnisipeanu's Waze on Cluster; turning it off gives Waze its usual place back.
- **Badge:** the model name, like "BMW X3 M40i", as text in the theme's font (GT3 top left, Sport, M and Minimal top centre, where BMW puts its own). Off by default.
- **Warnings:** oil, coolant and boost limits. A readout over its limit flashes red (oil 130°C and coolant 115°C by default, boost off).
- **Test the shift lights:** runs the rpm up to the shift point for about 4 seconds while the car stands.
- **Play demo:** the button at the top of the page plays a 60-second show on the cluster while the car stands (a pull through the gears with graded shifts, the limiter, braking, corners, boost, the oil warning once), with a DEMO tag. It stops at the end, on Stop, or as soon as the car moves, and nothing from it is kept.
- **Shift lights:** Count in (the default) fills the lights over about the last second before the shift point and flashes early by your reaction time; Fixed rpm band works as before. Ported from Redline (MIT).
- **Temperatures only when they matter** (off by default): oil and coolant turn blue while cold, yellow while warming, red over their limit; the outside temperature turns blue at 3°C (37°F) and under.
- **Night colours:** after sunset the theme's whites and greys dim to 60% (Auto, the default), or Off.
- **Units:** mph, °F, psi; km/h, °C, bar; or mph, °C, bar (UK). **Temperature** and **Pressure** can be set on their own (°C or °F, bar or psi), for example mph with °C and psi; Match Units (the default) follows Units.
- **Clock:** 12-hour or 24-hour (Apex, Veloce, Aero, Giallo).
- **Time zone (clock):** the head unit's clock runs on UTC, so pick your zone once. Named zones (US Eastern, Central, Mountain, Pacific, Alaska, Hawaii, Arizona, Canada Atlantic, Mexico, UK / Ireland / Portugal, Central Europe, Eastern Europe) change for daylight saving by themselves; for anywhere else, pick your offset from UTC. Night colours uses the same zone to work out sunset.
- **Fuel tank size:** the fuel gauge asks the engine unit for the level in %. Where the engine unit doesn't answer, it works it out from the litres the car reports and this size (65 L on an X3, 59 L on a 3 Series).
- **Redline:** where the red marks start on the rev scales (they always cover at least the last 500 rpm, and the yellow marks sit in the 700 rpm before them).
- **Shift point before redline:** how far below the redline the shift lights peak (300 rpm by default).
- **Cold-engine rev guard:** until the oil reaches 80°C, the shift point starts at 4500 rpm and climbs as the oil warms up.
- **Show boost** (on by default, every theme): off hides the boost gauge, for cars without a turbo or drivers who don't want it: the intake temperature shows in its place (Apex, Veloce, Circuit, Aero, Vetro), or the oil pressure on Hexa, which shows intake already (Giallo: intake in the boost row).
- **Leave room for the driver camera** (off by default): for newer cars with a driver attention camera in the top middle of the cluster, where other cars show the model badge. The shift lights and rev bars (GT3, Track, Dyno, Rally) become two mirrored wings either side of the camera that fill from the outer ends in towards it and meet at the shift point, Track's rpm numbers are left out, M's logo is hidden, and Ribbon's ribbon dips under the camera instead. The camera's spot is taken from where the badge sits on a car without one. On Apex, Circuit and Vetro, "Tach size with driver camera" sets how small the rev counter gets: Large (as before), Medium or Small, for cars where the camera hides more of the top of the dial from the driver's seat. Not yet tested on a car with a camera; please report how it lines up on yours.
- **Leave BMW's bottom strip clear** (off by default): for cars where BMW draws black boxes over the theme even with its gear letter uncovered (M cars, the G22 4 Series). The theme ends just above BMW's bottom strip and BMW's own clock, range and outside temperature show there instead of the theme's. Nothing is squeezed.
- **Holiday editions:** a string of glowing holiday lights along the top of every theme, and Ribbon's own holiday edition. Auto (the default) puts them on by the date: Thanksgiving in its week (Monday to Sunday), Christmas from December 1 to 26, New Year from December 27 to January 2, and the Fourth of July from July 1 to 5, then takes them off again. Or pick one holiday to keep it on, or Off. The date follows the Time zone (clock) setting.
- **G-meter** (its own tab): the range (0.8, 1.0, 1.2, 1.5 or 2.0 g at the edge; 1.2 by default), the trail (off, 1, 2 or 4 seconds), **Swap left / right** (if the dot goes the wrong way in a turn) and **Brake on top**, the best left, right, accelerating, braking and overall g of the drive with a Reset button, and a live copy of the meter. The g comes from the car's own acceleration sensor: parked on level ground it reads 0.00, and a hill adds a little.
- **Demo data:** fake driving data for trying it out parked. It switches back to the car's own data as soon as the car moves faster than 5 km/h.
- **Calibration grid:** a theme that draws lines every 50 px with labels, for checking on a photo where things land on the real screen. It also carries a few test marks used to measure cluster-render's limits on the car.
- **Map calibration:** a theme that leaves BMW's whole map window open with a grid through it, for photographing exactly what shows through the map cut-out with a navigation map up.

<p align="center"><img src="../../docs/images/page-cluster-settings.png" width="900" alt="The Settings tab with the time zone set to US Eastern"></p>

**Shift grades:** every upshift is graded on its peak rpm. EARLY means more than 250 rpm under the shift point, LATE more than 200 over it, COLD REV the same while the cold guard is on, LIMITER within 25 rpm of the redline, and anything in between is SPOT ON. Only shifts aimed at the shift point are graded: one more than 1500 rpm under it (an everyday shift) or one the gearbox made itself in D or S is left out, and the last grade stays on screen. When Redline 2.0.28 or newer is running, the shift point and the grade come from Redline, which learns a shift point for each gear.

## Requirements

[cluster-render](https://github.com/robertnisipeanu/idrive-apps), installed from the `robertnisipeanu/idrive-apps` Store source. Version 0.5.1 or newer lets the theme show together with HUD Widgets.

## On the car

Tested on a 2020 X3 M40i. Checked on the car: GT3 and Dyno draw complete, the Waze map shows inside GT3 and Sport, and a theme and a HUD layout show together. Still to be checked:

- the other themes on the real screen, including M since its 0.10.0 rework;
- whether BMW's warning lights still show over the dash (start the car with a seat belt off and look);
- the clock with a named time zone, and the fuel % from the engine unit;
- the Hybrid battery readout on a plug-in hybrid;
- Play demo, the count-in shift lights and the switch-off guard (0.16.0).

If something looks wrong on your car, the last line of the Settings tab says what the app is doing and why anything is not drawn. Please open an issue with it.

See [Use at your own risk](../../README.md#use-at-your-own-risk) before installing.

Enjoying it? You can [support the project on Ko-fi](https://ko-fi.com/jsbaughman).

Version history is in the repo's [CHANGELOG.md](../../CHANGELOG.md).
