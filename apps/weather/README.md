# Weather

Live weather on the iDrive 7 center screen, and a home-screen widget.

- **Now**: temperature, conditions, feels like, today's high and low, wind and gusts, humidity, dew point, UV, visibility, pressure, sunrise or sunset, rain or snow in the next 3 hours (15-minute bars), and the most serious active weather warning. The car's own outside temperature shows when the car sends it.
- **Hourly**: the next 24 hours: symbol, temperature curve, chance of rain and wind.
- **8 days**: each day's symbol, chance and amount of rain or snow, low-to-high range bar and wind.
- **Alerts**: the US National Weather Service's active warnings for the place, in full (none outside the US).
- **Place**: where the weather is for: the internet connection's location (city level) or a US ZIP code.
- **Widget**: current temperature, symbol, high and low, and a warning or the rain outlook, on the iDrive home screen.

It refreshes every 15 minutes while it runs, and when its page opens on a forecast older than 10 minutes. The last forecast is saved and shown at once on the next start, with its age.

## Needs internet

The app gets internet through the Store's **mgu-uplink** (a phone hotspot, Wi-Fi, USB tethering or an LTE stick: Store, Settings). Its `app.json` says `"internet": true`, which the kit's build turns into `"mguInternet": true` in the package, so the uplink lets it out. `net.js` resolves names with the uplink's DNS servers (`data/uplink.json`), as the head unit's own resolver doesn't reach the internet.

## Sources

- Weather: [Open-Meteo](https://open-meteo.com) (no key; CC BY 4.0; free for non-commercial use).
- Warnings: [api.weather.gov](https://www.weather.gov/documentation/services-web-api) active alerts for the point.
- Location: [GeoJS](https://www.geojs.io) by the connection's address (ipapi.co as a fallback); ZIP codes through [Zippopotam.us](https://zippopotam.us) (Open-Meteo's geocoder as a fallback).

The car's GPS position isn't in any SOME/IP signal the Store's apps know of, so the location comes from the internet address or the ZIP code. On a phone hotspot the internet address can place the car a city or two away: set a ZIP code to pin it.

## Bench

`WEATHER_FIXTURE=<saved Open-Meteo reply.json> node kit/tools/emu.js weather` runs the page without the network (Chicago, with a sample alert). `WEATHER_WIDGET_SHOT=<file.png>` also writes the big widget's picture once a forecast is in.
