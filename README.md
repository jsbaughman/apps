<h1 align="center">bimmer-lab apps</h1>

<p align="center">Apps for BMW iDrive 7 head units (MGU), installed through the community MGU Store.<br>See all the themes at <a href="https://cluster-works.com">cluster-works.com</a>.</p>

<p align="center"><img src="docs/images/cluster-notte.png" width="900" alt="Notte on the instrument cluster"></p>

## Cluster Themes (free)

<img src="apps/cluster_themes/icon.png" width="72" align="left" alt="Cluster Themes icon">

Redraws the whole instrument cluster in one of three free themes, or Off for BMW's own cluster. Pick one on the center screen, or let it follow the SPORT / COMFORT / ECO PRO buttons. Eleven more themes are in [Cluster Themes Pro](#cluster-themes-pro-paid). [Read more](apps/cluster_themes/README.md)

### Apex

A needle dash in a mid-engine supercar style: boost and oil temperature bars on the left, tyre pressures on the right, all on carbon with a muted red glow.

<p align="center"><img src="docs/images/cluster-apex.png" width="900" alt="Apex"></p>

### Veloce

An Italian supercar style: a wide arc of lit rev tiles round a big red gear, on a dark hex-cell backdrop.

<p align="center"><img src="docs/images/cluster-veloce.png" width="900" alt="Veloce"></p>

### Circuit

A German track-car style: three round dials with red number bands on carbon, white type and blue tyre temperatures.

<p align="center"><img src="docs/images/cluster-circuit.png" width="900" alt="Circuit"></p>

## Cluster Themes Pro (paid)

<img src="apps/cluster_themes/icon.png" width="72" align="left" alt="Cluster Themes Pro icon">

Eleven more themes for the instrument cluster, in a paid app ($50) licensed to one car by its VIN: Polare, Cromo, Cromo Holiday, Aero, Vetro, Hexa, Giallo, Rosso, Viaggio, Notte and Pista. It works like Cluster Themes, with the same settings and drive mode switching, and the two apps can both be installed: whichever you last picked a theme in draws the cluster. See [Getting Cluster Themes Pro](#getting-cluster-themes-pro).

### Polare

Blue on the left, red on the right: a tach with a live rev band and a speed sweep round its ring, the speed and a big gear in the middle, and seven gauges round it (oil pressure, oil temperature, coolant, intake air, fuel, boost, outside temperature). At the shift point the band and the gear turn red and the chevron lights flare.

<p align="center"><img src="docs/images/cluster-polare.png" width="900" alt="Polare"></p>

### Cromo

Five dials in polished dark chrome: a yellow needle over a rev band that lights to the revs and flashes at the shift point, the speed in a chrome-framed window, the tyres' pressures and temperatures round the car, fuel and range, coolant, oil and boost bars that turn red when hot, and a live G-force meter.

<p align="center"><img src="docs/images/cluster-cromo.png" width="900" alt="Cromo"></p>

### Cromo Holiday

Cromo for the season: a snowy village at night behind the tach with Santa waving over the speed window, snow on every dial, holly, presents at its foot, a sleigh for the car and a candy-cane needle. Cromo itself is unchanged.

<p align="center"><img src="docs/images/cluster-cromo-holiday.png" width="900" alt="Cromo Holiday"></p>

### Aero

A British hypercar style: a silver rev rail across the top of deep navy, with orange accents and a big gear in the middle.

<p align="center"><img src="docs/images/cluster-aero.png" width="900" alt="Aero"></p>

### Vetro

An Italian GT style: a round dial under glass on a perforated metal floor, framed by blue glass panels.

<p align="center"><img src="docs/images/cluster-vetro.png" width="900" alt="Vetro"></p>

### Hexa

A wide glass rev arc over a floor of raised hex tiles lit cyan, with readouts in angled glass panels on both sides.

<p align="center"><img src="docs/images/cluster-hexa.png" width="900" alt="Hexa"></p>

### Giallo

A hooded rev counter with a yellow face, lit through like the classic yellow dials, between two round pods.

<p align="center"><img src="docs/images/cluster-giallo.png" width="900" alt="Giallo"></p>

### Rosso

A round rev counter with the gear in its middle, between two lens-shaped panels on red carbon.

<p align="center"><img src="docs/images/cluster-rosso.png" width="900" alt="Rosso"></p>

### Viaggio

A touring layout: Waze's map across the whole cluster, with a small rev counter at the left and the speed up top.

<p align="center"><img src="docs/images/cluster-viaggio.png" width="900" alt="Viaggio"></p>

### Notte

A chrome-ringed rev counter between a map or readout panel and a now playing panel, on deep navy with blue edge light.

<p align="center"><img src="docs/images/cluster-notte.png" width="900" alt="Notte"></p>

### Pista

A race-car style rev band with shift lights over a big speed, oil, coolant and boost bars on the left, and the tyre pressures on the right (or Waze's map in Comfort).

<p align="center"><img src="docs/images/cluster-pista.png" width="900" alt="Pista"></p>

## HUD Widgets

<img src="apps/idrive_hud_widgets/icon.png" width="72" align="left" alt="HUD Widgets icon">

Puts your own readouts on the windshield HUD: gear, shift lights, boost, oil, coolant and intake temperatures, a G-meter and trip figures. Ten layouts, in Classic, M and Night colours (Cruise and Retro bring their own). [Read more](apps/idrive_hud_widgets/README.md)

## Setting up

Each app has its own page on the center screen, opened from the apps menu. Pick a theme or layout there, give each drive mode its own, choose what every readout shows, and set your time zone and units.

## Install

1. Install **cluster-render** first. Both apps draw through it. It comes from the `robertnisipeanu/idrive-apps` Store source. With version 0.5.1 or newer, a cluster theme and a HUD layout can show at the same time.
2. In the Store, go to **Settings, Add source**, enter **`jsbaughman/apps`**, and install the apps you want.
3. Open the app from the apps menu on the center screen to pick a theme or layout.
4. The head unit's clock runs on UTC, so set **Settings, Time zone (clock)** to your zone once (for example US Eastern). Named zones change for daylight saving by themselves.

### Getting Cluster Themes Pro

**$50, one car.**

1. Pay **$50** at [cluster-works.com](https://cluster-works.com/#pro) or [PayPal's page](https://www.paypal.com/ncp/payment/HA783JZ25EXBA), with PayPal or a debit or credit card. Give your car's **VIN** (17 characters; iDrive shows it under Mobile devices, Settings) and your **GitHub username** (free to make at github.com) at checkout. If the checkout had no place for them, email them to the seller address on your PayPal receipt.
2. Once your license is made, GitHub emails you an invitation to the `Cluster-Works/apps-pro` repository: accept it. Then, in the Store go to **Settings, Accounts, Sign in with GitHub**, scan the code with your phone and sign in.
3. Add the source **`Cluster-Works/apps-pro`** and install **Cluster Themes Pro**. Its screen shows *License: active for this car*.

The license works in the car whose VIN it was made for, and nowhere else.

The Store builds each app on the car from this repo. No BMW code is in it. Both apps are tested on a 2020 X3 M40i and a 2022 G82 M4, as is Cluster Themes Pro; each app's page says what has been checked on the car and what is still open. Version history is in [CHANGELOG.md](CHANGELOG.md).

## Use at your own risk

These are unofficial apps made by hobbyists. They are not made, approved or supported by BMW, and the people who wrote them are not responsible for anything that happens to your car or to you while using them.

- Installing apps that don't come from BMW on your head unit is done at your own risk and may affect your warranty.
- The apps only read data from the car. They never write to or change any control unit.
- A cluster theme or HUD layout draws over BMW's own displays. Readouts are for information only: don't rely on them for safety, and always follow BMW's own warnings. If anything looks wrong, pick Off and BMW's display comes back.
- Don't set up or change the apps while driving. Keep your eyes on the road.
- The apps are provided as is, without any warranty, under the MIT licence. You use them entirely at your own risk.

## Support

Cluster Themes and HUD Widgets are free. If you enjoy them and want to say thanks, you can buy me a coffee on [Ko-fi](https://ko-fi.com/jsbaughman). It's never expected, and it helps keep new themes coming.

## Credits

- [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps): the MGU App Kit (MIT) these apps are built on, and the Redline app the shift scoring comes from (Redline's HUD by [@biscotit](https://github.com/biscotit)).
- [robertnisipeanu/idrive-apps](https://github.com/robertnisipeanu/idrive-apps): cluster-render, which draws on the HUD and the cluster.
- Barlow, Michroma and Orbitron typefaces (SIL Open Font License).

## Licence

MIT. Third-party parts are listed in each app's `NOTICE`. To work on the apps, see [docs/DEVELOPING.md](docs/DEVELOPING.md).
