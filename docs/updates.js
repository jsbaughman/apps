// The theme updates shown on cluster-works.com/updates.html, newest first.
//
// To add a release, copy the first entry, put it at the top and fill it in:
//   date:    the day it went out, 'YYYY-MM-DD'
//   app:     'pro' (Cluster Themes Pro) or 'free' (Cluster Themes)
//   version: the app's version, like '1.6.0'
//   title:   one short line on what changed
//   themes:  the themes it touches; the first one's picture (images/cluster-<name>.png) is shown
//   kind:    'new' (a new theme), 'feature', 'look' (a visual change) or 'fix'
//   text:    a sentence or two for drivers; HTML is allowed
//   car:     optional, true once it has been seen working on a car
//   image:   optional, a picture in images/ to show instead of the theme's (a close-up of what changed)
// Then set the ?v= after updates.js in updates.html to today's date, so browsers fetch the new list instead of a cached one.
window.UPDATES = [
  {
    date: '2026-12-22', app: 'pro', version: '1.29.0', kind: 'feature',
    themes: ['Veloce'],
    title: 'Veloce: a map view',
    text: 'Veloce now shows the Waze map in a window under its rev arc, with the speed in the window\'s corner (turn on "Show Waze map inside the theme"). The arc is wider, with a silver frame, and the four small gauges sit in the upper corners. With no map, the speed is big in the middle.',
  },
  {
    date: '2026-12-22', app: 'pro', version: '1.28.7', kind: 'look',
    themes: ['Arco Map', 'Viaggio'],
    title: 'Arco Map and Viaggio: a sharper map',
    text: 'As in Gemelli, the phone now draws the map at a bigger size for these themes, so it is stretched less and looks sharper in the same window. Roads and street names are smaller and more of the area shows. It needs Waze on Cluster 0.18.0 and cluster-render 0.10.0 or newer, and starts the next time the phone connects.',
  },
  {
    date: '2026-12-22', app: 'pro', version: '1.28.6', kind: 'look',
    themes: ['Gemelli'],
    title: 'Gemelli: a sharper map',
    text: 'The phone now draws the map at a bigger size for Gemelli, so it is stretched less and looks sharper in the same window. Roads and street names are a little smaller and more of the area shows. It needs Waze on Cluster 0.18.0 and cluster-render 0.10.0 or newer, and starts the next time the phone connects.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.28.5', kind: 'look',
    themes: ['Gemelli'],
    title: 'Gemelli: blue sweeps and bolder ticks',
    text: 'The speed and rev sweeps are now a blue gradient behind the red needle, with thicker ticks that fade inward and a shadow under the numbers. The dark shade reaches further over the map, and the panels behind the speed, tyre and BC gauges are more see-through.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.28.4', kind: 'look',
    themes: ['Angled'],
    title: 'Angled: smaller range and outside temperature',
    text: 'The fuel range and outside temperature along the bottom are 20% smaller, and the oil temperature sits a little lower, clear of its label.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.28.3', kind: 'fix',
    themes: ['Angled', 'Gemelli'],
    title: 'Angled and Gemelli: the sweeps follow their gauges',
    text: 'On the car, Angled\'s blue rev sweep was skewed and ran outside the tach. It now fills the slanted bar and climbs with your revs. The same fix straightens the sweeps on Gemelli\'s speedometer, fuel and coolant gauges.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.28.2', kind: 'look',
    themes: ['Gemelli'],
    title: 'Gemelli: darker shade, deeper sweep',
    text: 'The dark shade where the map meets the speedometer and rev counter is darker and reaches further in, and their grey sweep now reaches the tips of the long ticks.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.28.1', kind: 'fix',
    themes: ['Gemelli'],
    title: 'Gemelli: covers the bottom strip, easier to read over the map',
    text: 'The theme now covers BMW\'s bottom strip (only the gear letter shows through), the Waze arrow sits higher in the map, the speed and tyre pressures sit on see-through dark panels, and the dark shade round the map reaches further in.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.28.0', kind: 'new',
    themes: ['Gemelli'],
    title: 'New theme: Gemelli',
    text: 'Twin arcs round an oval <b>Waze map</b>: speed on the left, revs on the right with nine shift lights between them, solid red needles with a grey sweep, and small fuel and coolant gauges. The BC button shows water temperature and boost, then hybrid charge and EV range.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.27.0', kind: 'new',
    themes: ['Angled'],
    title: 'New theme: Angled',
    text: 'A slanted red bar tach that lights up to your revs, beside a big <b>Waze map</b> with the next turn on a card (BMW nav or Apple Maps). Your speed and gear sit over the map, the speed limit sign over the gauges, with oil temperature and fuel ladders.',
  },
  {
    date: '2026-12-21', app: 'pro', version: '1.26.4', kind: 'look',
    themes: ['Angolo'],
    title: 'Angolo: clear of the hood',
    text: 'The top speed number and the tach\'s 8, which sat under the hood, are gone, and the mph and RPM x1000 labels moved in a little.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.26.3', kind: 'fix',
    themes: ['Angolo'],
    title: 'Angolo: no stock cluster in the map view',
    text: 'In the map view the theme\'s background no longer turns see-through, so the stock cluster stays hidden.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.26.2', kind: 'fix',
    themes: ['Angolo'],
    title: 'Angolo: clean map view',
    text: 'The map in the middle now has a solid backing, so BMW\'s own cluster no longer shows faintly through it.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.26.1', kind: 'look',
    themes: ['Angolo'],
    title: 'Angolo: sits lower, top in view',
    text: 'The whole theme moved down, so its top clears the hood and its bottom row (range and outside temperature) covers BMW\'s strip like the other themes.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.26.0', kind: 'new',
    themes: ['Angolo'],
    title: 'New theme: Angolo',
    text: 'An angular blue cluster: speed and rev bands that light up either side (up to 200 mph), nine shift lights, fuel and oil temperature ladders, and a car with each tyre\'s pressure. Press BC and the <b>Waze map</b> fills the middle panel in the car\'s place.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.25.3', kind: 'look',
    themes: ['Gara'],
    title: 'Gara: bigger tach numbers, tidier layout',
    text: 'The tach numbers are larger and sit centred under their notches, the tyre gauge sits a little lower, and the readings on the right are a touch smaller, and their bars stand out more.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.25.2', kind: 'look',
    themes: ['Gara'],
    title: 'Gara: cleaner, sharper look',
    text: 'The borders around the gear, boost and gauges are gone for a cleaner look, and the background is sharp again.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.25.1', kind: 'fix',
    themes: ['Gara'],
    title: 'Gara: no more stock cluster showing through',
    text: 'Gara now uses a lot less of the cluster\'s picture memory, so the car draws its whole background and none of the stock cluster shows through the middle.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.25.0', kind: 'new',
    themes: ['Gara'],
    title: 'New theme: Gara',
    text: 'A neon blue race cluster: a straight rev bar under nine hex shift lights, a big centre gear, boost, water and oil temperature and oil pressure bars, and a car showing each tyre\'s pressure <b>and temperature</b>.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.24.1', kind: 'look',
    themes: ['Arco Garage', 'ArcoX6M', 'ArcoM3', 'Corsa'],
    title: 'Exhaust flames only above 2000 rpm',
    text: 'The exhaust flames in Arco Garage, ArcoX6M, ArcoM3 and Corsa now fire only on gear changes with the revs at 2000 rpm or more, so gentle shifts around town stay clean.',
  },
  {
    date: '2026-12-20', app: 'pro', version: '1.24.0', kind: 'feature',
    themes: ['Arco Garage', 'Cerchio'], image: 'update-arcogarage-x3m.jpg',
    title: 'Arco Garage and Cerchio: X3 M',
    text: 'A white X3 M is now a choice in the <b>Car</b> setting. In Arco Garage it gets the white-hot flames out of its four exhaust tips on gear changes; Cerchio shows it standing in the tach.',
  },
  {
    date: '2026-12-19', app: 'pro', version: '1.23.1', kind: 'fix',
    themes: ['ArcoX6M', 'Arco', 'ArcoM3'],
    title: 'Arco themes: rev band reaches the rim',
    text: 'In ArcoX6M, Arco and ArcoM3 the lit rev band now goes all the way up to its top rim; between 2 and 4.5 a dark strip used to show above it.',
  },
  {
    date: '2026-12-19', app: 'pro', version: '1.23.0', kind: 'new',
    themes: ['ArcoX6M'],
    title: 'New theme: ArcoX6M',
    text: 'Arco\'s arched blue tach round a blue X6 M, with flames out of its four exhaust tips on gear changes. The info panel on the right now reaches down to the footer and shows the Waze map; the BC button turns it through boost and oil temp, water temp and oil pressure, now playing, and hybrid charge, then back to the map.',
  },
  {
    date: '2026-12-18', app: 'pro', version: '1.22.2', kind: 'look',
    themes: ['Arco Garage'],
    title: 'Arco Garage: smaller cars',
    text: 'Every car in Arco Garage now sits smaller in the middle: the X6 M and X5 M 20% smaller, the M3 and M4 15% smaller, each still on the same floor with its flames lined up on its exhaust tips.',
  },
  {
    date: '2026-12-18', app: 'pro', version: '1.22.0', kind: 'new',
    themes: ['Cerchio'],
    title: 'New theme: Cerchio',
    text: 'A round chrome tach with your car standing in its face: the M3, X6 M, X5 M or M4 from the <b>Car</b> setting (shared with Arco Garage), or none with <b>Car in the tach</b> off, which puts your speed in the middle of the tach. Evenly spread numbers, a glossy floor that reflects the car and the tach, the Waze map in a window top left, and Now Playing in that window when the map is off.',
  },
  {
    date: '2026-12-18', app: 'pro', version: '1.21.1', kind: 'look',
    themes: ['Arco Garage'],
    title: 'Arco Garage: a new M4',
    text: 'The M4 in Arco Garage\'s <b>Car</b> setting is now a new drawing of the G82 M4, with the flames lined up on its four exhaust tips.',
  },
  {
    date: '2026-12-18', app: 'pro', version: '1.21.0', kind: 'new',
    themes: ['Arco Garage'],
    title: 'New theme: Arco Garage, pick your car',
    text: 'ArcoM3 Map and ArcoX6M Map are now one theme, Arco Garage, with a <b>Car</b> setting: the M3, the X6 M, and new, a black X5 M and a grey G82 M4. Each car gets white-hot flames out of its own four exhaust tips, and the speed limit sign now shows bottom right. If your car was on ArcoM3 Map or ArcoX6M Map, it moves to Arco Garage with the same car.',
  },
  {
    date: '2026-12-17', app: 'pro', version: '1.20.0', kind: 'new',
    themes: ['ArcoX6M Map'],
    title: 'New theme: ArcoX6M Map',
    text: 'ArcoM3 Map with a blue X6 M in the middle: Arco\'s arched rev band, your speed over the Waze map, the info panel the BC button cycles, and white-hot flames out of the X6 M\'s four exhaust tips on every gear change.',
  },
  {
    date: '2026-12-17', app: 'pro', version: '1.19.0', kind: 'look',
    themes: ['Arco Map'],
    title: 'Arco Map: softer map edges, car arrow raised',
    text: 'The Waze map now fades softly into the speed panel, the info panel and the frame instead of meeting them with hard lines, and your car\'s arrow sits higher up the map instead of on the bottom frame, so you can see more of the road behind it.',
  },
  {
    date: '2026-12-16', app: 'pro', version: '1.18.0', kind: 'feature',
    themes: ['Apex', 'Veloce', 'Circuit'],
    title: 'Apex, Veloce and Circuit move to Pro',
    text: 'The three themes that were in the free Cluster Themes app are now part of Cluster Themes Pro, at the end of the Themes list, with all their settings. That makes twenty-three themes in Pro. The free Cluster Themes app is retired: a car that has it keeps it, without updates.',
  },
  {
    date: '2026-12-16', app: 'pro', version: '1.17.2', kind: 'look',
    themes: ['ArcoM3 Map'],
    title: 'ArcoM3 Map: new look and ArcoM3\'s flames',
    text: 'ArcoM3 Map now matches its finished design: a clean M3 rear with quad exhaust tips, the rev band tapering to a point past the 8, and the map window reaching out to the blue border. It also gets ArcoM3\'s new flames: one white-hot jet on an upshift, and two quick pops then the long jet on a downshift.',
  },
  {
    date: '2026-12-16', app: 'pro', version: '1.17.1', kind: 'look',
    themes: ['ArcoM3'], image: 'update-arcom3-torch.jpg',
    title: 'ArcoM3: new exhaust flames',
    text: 'ArcoM3\'s flames now look like a real exhaust pop: each tip glows white-hot and a long, streaky jet shoots out to the side. An upshift fires one jet; a downshift gives two quick small pops and then the long jet.',
  },
  {
    date: '2026-12-15', app: 'pro', version: '1.17.0', kind: 'new',
    themes: ['ArcoM3 Map'],
    title: 'New theme: ArcoM3 Map',
    text: 'Arco\'s gauges, full height, with a grey M3 in the middle and the Waze map in a window under your speed. ArcoM3\'s orange flames burst out of the four exhaust tips on every gear change, the tyre pressures sit right beside the wheels, and Arco\'s info panel cycles with the BC button through boost and oil temperature, water temperature and oil pressure, now playing, and hybrid charge.',
  },
  {
    date: '2026-12-15', app: 'pro', version: '1.16.1', kind: 'fix',
    themes: ['Arco Map'],
    title: 'Arco Map: the info panel and speed panel edges show whole',
    text: 'The info panel\'s left edge was cut off, and the speed panel had a dark wedge at its top right. Both now show as in the design: the info panel\'s whole rim and corners, and the speed panel fading into the map.',
  },
  {
    date: '2026-12-15', app: 'pro', version: '1.16.0', kind: 'new',
    themes: ['Arco Map'],
    title: 'New theme: Arco Map',
    text: 'Arco\'s gauges with the Waze map filling the frame: a flatter arched rev band lit to your revs, the drive mode under it, your speed in its own panel, the gear and tyre pressures up top, and Arco\'s info panel that the BC button cycles through boost and oil temperature, water temperature and oil pressure, now playing, and hybrid charge. With no map showing, the frame is plain navy.',
  },
  {
    date: '2026-12-15', app: 'pro', version: '1.15.3', kind: 'fix',
    themes: ['Arco', 'ArcoM3', 'Pista'],
    title: 'Arco and ArcoM3 draw whole again; Pista without the map',
    text: 'Arco and ArcoM3 could leave their right third out, so BMW\'s own rev counter showed through, mostly after trying a few other themes: each theme you picked kept its fonts in the cluster\'s picture memory. Changing theme now frees them, and Arco and ArcoM3 need less picture memory. Pista no longer shows Waze\'s map: its right panel always shows the tyres.',
  },
  {
    date: '2026-12-15', app: 'free', version: '0.37.9', kind: 'fix',
    themes: ['Notte', 'Aero', 'Vetro', 'Hexa', 'Giallo', 'Rosso', 'Viaggio'],
    title: 'Switching themes no longer uses up picture memory',
    text: 'Each theme you picked kept its fonts in the cluster\'s picture memory until the car restarted. Changing theme now frees them. HUD Widgets 0.17.8 has the same fix.',
  },
  {
    date: '2026-12-15', app: 'pro', version: '1.15.2', kind: 'fix',
    themes: ['Corsa', 'Arco', 'ArcoM3', 'Cinque', 'Rettilineo', 'Rotondo', 'Sportivo', 'Polare', 'Cromo', 'Pista'],
    title: 'Manual cars: neutral no longer shows R after reversing',
    text: 'On a manual gearbox, once you had been in reverse, neutral showed R from then on, even after the car had been off for hours, until the head unit restarted. Neutral now shows N again as soon as you come out of reverse. Thanks to the M4 6MT driver who reported it.',
  },
  {
    date: '2026-12-15', app: 'free', version: '0.37.8', kind: 'fix',
    themes: ['Notte', 'Aero', 'Vetro', 'Hexa', 'Giallo', 'Rosso', 'Viaggio'],
    title: 'Manual cars: neutral no longer shows R after reversing',
    text: 'On a manual gearbox, once you had been in reverse, neutral showed R until the head unit restarted. Neutral now shows N again as soon as you come out of reverse. HUD Widgets 0.17.7 has the same fix.',
  },
  {
    date: '2026-12-14', app: 'pro', version: '1.15.0', kind: 'new',
    themes: ['ArcoM3'],
    title: 'New theme: ArcoM3',
    text: 'Arco with a grey M3 saloon seen from behind in place of the white M4, and orange flames bursting out of its four exhaust tips every time you change gear: a fireball on an upshift, a few pops on a downshift. Everything else and every setting is Arco\'s; the flames can be turned off with the Exhaust flames setting. The HV battery setting now also shows on Arco\'s settings page.',
  },
  {
    date: '2026-12-14', app: 'pro', version: '1.14.1', kind: 'fix',
    themes: ['Arco'],
    title: 'Installs again',
    text: '1.14.0 could not be installed: the Store stopped with "the build failed" because the app came out just over the space your car gives it. 1.14.1 stores the theme picker\'s pictures a little more compactly, so it installs again. Every theme looks the same as before.',
  },
  {
    date: '2026-12-14', app: 'pro', version: '1.14.0', kind: 'new',
    themes: ['Arco'],
    title: 'New theme: Arco',
    text: 'An arched blue rev band from 0 to 8 that lights up to your revs, its red zone glowing brighter as you reach it and the whole band flashing red at the shift point. Your speed sits big on the left, the gear big on the right with a small A or M, and a white M4 in the middle. A tyre diagram top left shows each pressure, its wheels green at 30 psi or more and red under. The info panel on the right shows boost and oil temperature, and the BC button cycles it to water temperature and oil pressure, what is playing on the radio, then hybrid charge and electric range (with the HV battery setting on). Along the bottom: the fuel bar and miles to empty (amber under 50, red under 25), the odometer and the outside temperature.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.13.2', kind: 'look',
    themes: ['Cinque'],
    title: 'Cinque: speedometer to 200 mph, map clear of its numbers',
    text: 'The speedometer now runs evenly from 0 to 200 mph (0 to 300 km/h), with a number every 20. The map in its middle moved down and to the right so none of the numbers sit on its edge.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.13.1', kind: 'fix',
    themes: ['Cinque'],
    title: 'Installs again: the app fits the car\'s space',
    text: '1.13.0 was too big for the space your car gives an app, so the Store refused it and kept the version you had. 1.13.1 stores the theme pictures more compactly: every theme looks exactly the same, and the app is smaller than 1.12 was.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.13.0', kind: 'new',
    themes: ['Cinque'],
    title: 'New theme: Cinque',
    text: 'Five round gauges, every needle live. From left to right: boost (0 to 35 psi), a speedometer with the Waze map in its middle, a big round tach with your speed, gear and range inside it (its needle turns red from 7000), oil pressure over oil temperature, and coolant. The scales follow your units: mph or km/h, °F or °C, psi or bar. The BC button turns the map into hybrid charge and electric range, then what is playing on the radio, then back. A car above the gauges shows its tyres green at 30 psi or more and red under, the speed limit sign your car reads sits top left, and the bottom bar shows the fuel, drive mode and outside temperature, leaving BMW\'s gear box clear.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.12.2', kind: 'feature',
    themes: ['Rettilineo'],
    title: 'Rettilineo: higher map arrow and the speed limit sign',
    text: 'The Waze map is lined up so your car\'s arrow sits higher in the window, with more road ahead of it and the map less zoomed. The speed limit sign your car reads now shows at the top left of the map.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.12.0', kind: 'new',
    themes: ['Rettilineo'],
    title: 'New theme: Rettilineo',
    text: 'A straight blue rev bar runs along the top from 0 to 8 and lights up to your revs, turning bright red from 7000 and all red at your shift point. The Waze map fills the left, or what is playing on the radio when the map is off, with the drive mode in its tag below. On the right are your speed, a big gear and two gauges: boost and oil temperature, which the BC button cycles to water temperature and oil pressure, then to hybrid charge and electric range. The bottom row has no clock and leaves BMW\'s gear box clear. It shows your range and fuel, a car whose tyres turn green at 30 psi or more and red under, the coolant and the outside temperature.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.10.1', kind: 'fix',
    themes: ['Rotondo', 'Sportivo', 'Corsa', 'Polare', 'Cromo', 'Pista'],
    title: 'Smoother tach while you accelerate',
    text: 'With the tach set to Predictive (with or without gear shifts), the needle now climbs smoothly as you accelerate instead of stepping about 10 times a second. Your car sends the revs roughly 10 times a second and not quite evenly; the needle now keeps its own pace between readings and eases into each one. Shifts and lifting off stay as quick as before.',
  },
  {
    date: '2026-12-13', app: 'free', version: '0.37.6', kind: 'fix',
    themes: ['Apex', 'Veloce'],
    title: 'Smoother tach while you accelerate',
    text: 'With the tach set to Predictive (with or without gear shifts), the needle now climbs smoothly as you accelerate instead of stepping about 10 times a second. Shifts and lifting off stay as quick as before.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.10.0', kind: 'new',
    themes: ['Rotondo'],
    title: 'New theme: Rotondo',
    text: 'A round blue tach from 0 to 8 that lights up to your revs, its red zone glowing as you reach it, with a big gear and your speed in the middle. The panel on the left shows the Waze map, or what is playing on the radio when the map is off. On the right, a top-down car shows each tyre green at 30 psi or more and red under, beside two gauges: boost and oil temperature, which the BC button cycles to water temperature and oil pressure, then to hybrid charge and electric range. The design fills the whole cluster, with the drive mode, range, clock and outside temperature along the bottom.',
  },
  {
    date: '2026-12-13', app: 'pro', version: '1.9.0', kind: 'new',
    themes: ['Sportivo'],
    title: 'New theme: Sportivo',
    text: 'A blue arched tach from 0 to 8 whose red zone lights up as you reach it, with a big gear and your speed in the middle. Sport displays on the left show live torque and horsepower; on the right, oil temperature and boost gauges (0 to 35 psi) that the BC button swaps for hybrid charge and electric range. A top-down car shows each tyre green at 30 psi or more and red under, the speed limit sign your car reads sits far left, and a bar along the bottom has the clock, range, drive mode, fuel, coolant and outside temperature.',
  },
  {
    date: '2026-12-12', app: 'pro', version: '1.8.0', kind: 'feature',
    themes: ['Corsa'], image: 'update-corsa-speed-limit.png',
    title: 'Corsa shows the speed limit sign',
    text: 'The speed limit your car\'s own cluster shows (Speed Limit Info, when your car has it and it\'s on) now sits in Corsa\'s top left corner: a US SPEED LIMIT sign in mph, the round red-ringed one in km/h. It goes away when the car knows no limit.',
  },
  {
    date: '2026-12-11', app: 'pro', version: '1.7.1', kind: 'new',
    themes: ['Corsa'],
    title: 'New theme: Corsa',
    text: 'A blue arched rev band from 0 to 8, its red zone lighting up as you reach it and the whole band flashing red at the shift point. In the middle a big red gear with the R N 1-7 strip and A or M for the gearbox, below it a top-down car whose tyres show green at 30 psi or more and red under. The drive mode, odometer and speed sit along the bottom, and the BC button swaps the G-meter for boost and oil temperature gauges.',
  },
  {
    date: '2026-12-10', app: 'pro', version: '1.6.0', kind: 'feature',
    themes: ['Cromo', 'Cromo Holiday'],
    title: 'The BC button puts now playing in Cromo\'s G-Force dial',
    text: 'Press the BC button on the end of the left stalk and the G-Force dial turns into Now Playing: the song title, the artist and the elapsed time. Press it again to get the G-meter back.',
  },
  {
    date: '2026-12-10', app: 'pro', version: '1.5.2', kind: 'look',
    themes: ['Cromo', 'Cromo Holiday'],
    title: 'Gauge labels 20% larger',
    text: 'Tyres, F and E, Coolant, Oil, Boost, G-Force, 1/min x 1000, MPH and P R N D are all 20% larger, so they read at a glance. The numbers stay the same size.',
  },
  {
    date: '2026-12-09', app: 'pro', version: '1.5.0', kind: 'new',
    themes: ['Polare'],
    title: 'New theme: Polare',
    text: 'Blue on the left, red on the right: a tach with a live rev band and a speed sweep round its ring, the drive mode, speed and a big gear in the middle, and seven gauges for oil pressure, oil temperature, coolant, intake air, fuel, boost and the outside temperature. The chevron lights flare at the shift point.',
  },
  {
    date: '2026-12-09', app: 'pro', version: '1.4.1', kind: 'fix', car: true,
    themes: ['Pista'],
    title: 'Now playing shows next to Waze\'s map',
    text: 'Fixes the blank Now Playing panel from 1.4.0 when Waze\'s map is on the cluster.',
  },
  {
    date: '2026-12-09', app: 'pro', version: '1.4.0', kind: 'feature',
    themes: ['Pista'],
    title: 'The BC button switches Pista\'s left panel to now playing',
    text: 'Press the BC button on the end of the left stalk and the oil, coolant and boost bars give way to the song that is playing: title, artist and elapsed time. Press it again to bring them back.',
  },
  {
    date: '2026-12-09', app: 'pro', version: '1.3.0', kind: 'new',
    themes: ['Cromo Holiday'],
    title: 'New theme: Cromo Holiday',
    text: 'Cromo for the season: a snowy village at night behind the tach with Santa waving over the speed window, snow and holly on every dial, presents at its foot, a sleigh for the car and a candy-cane needle.',
  },
  {
    date: '2026-12-08', app: 'pro', version: '1.2.1', kind: 'look',
    themes: ['Cromo'],
    title: 'Larger type on the tyre dial and readings',
    text: 'The tyre pressures and temperatures and the coolant, oil and boost readings are about 15% larger.',
  },
  {
    date: '2026-12-08', app: 'pro', version: '1.2.0', kind: 'new',
    themes: ['Cromo'],
    title: 'New theme: Cromo',
    text: 'Five dials in polished dark chrome: a yellow needle and a rev band that flashes at the shift point, tyre pressures and temperatures, fuel and range, coolant, oil and boost bars, and a live G-force meter.',
  },
  {
    date: '2026-12-07', app: 'pro', version: '1.1.0', kind: 'new',
    themes: ['Notte', 'Aero', 'Vetro', 'Hexa', 'Giallo', 'Rosso', 'Viaggio'],
    title: 'Seven more themes join Pro',
    text: 'Aero, Vetro, Hexa, Giallo, Rosso, Viaggio and Notte join Pista in Cluster Themes Pro.',
  },
  {
    date: '2026-12-07', app: 'pro', version: '1.0.0', kind: 'new', car: true,
    themes: ['Pista'],
    title: 'Cluster Themes Pro launches with Pista',
    text: 'The Pro app, licensed to your car by its VIN, starting with Pista: a race-car rev band with shift lights over a big speed, oil, coolant and boost bars on the left, and tyre pressures on the right or Waze\'s map in Comfort.',
  },
  {
    date: '2026-12-07', app: 'free', version: '0.37.0', kind: 'feature',
    themes: ['Apex', 'Veloce', 'Circuit'],
    title: 'Apex, Veloce and Circuit stay free',
    text: 'The free Cluster Themes app keeps Apex, Veloce and Circuit, with the same settings and drive mode switching as Pro.',
  },
];
