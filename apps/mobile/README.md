# Sakay Iloilo for Android

Sakay Iloilo is a landmark-based commute planner for Iloilo City. This standalone mobile project uses React Native, Expo, TypeScript, and MapLibre Native.

## What the app does

- **Plan a trip.** Choose from 25 landmarks. The planner checks 9 jeepney routes and the airport shuttle. It prefers direct rides and looks for one-transfer options when a direct ride is unavailable.
- **Estimate fares and travel time.** Review the road distance, time range, and separate traditional and modernized jeepney fares. Apply a 20% discount where eligible. Ask the dispatcher for shuttle fares.
- **Know what to ride.** Each ride shows the route number, direction to look for on the signboard, and where to board, transfer, or get off.
- **Follow the route on a map.** See numbered pins and animated direction dashes. Switch between OpenStreetMap, CARTO, and OpenStreetMap 3D, fit the route, or pause the animation. The bundled route outline works without street tiles.
- **See your live location.** Tap **My location** on the street map. The first GPS fix centers the map, and the blue dot moves as your position changes. Tap **Stop live location** to end the updates. Tracking pauses when the app is in the background and ends when you leave the map.
- **Save map pins.** Open the Map tab, choose **Add a pin**, and tap a location. Each note is stored on the device and can be edited from My map pins.
- **Recognize landmarks.** Tap a landmark pin to see its name, district, and offline photo. Highlighted pins show the selected starting point and destination.
- **Explore jeepneys.** Search the 25-route directory by number, landmark, or older route name. Browse landmark photos and directions for the mapped routes.
- **Learn local riding basics.** The Ride guide explains loading areas, signboards, and phrases such as “Lugar lang.”

Route paths are approximate. Confirm the signboard and loading area with the driver. Planning and directory lookup use bundled data. The street map and source links use the internet.

## Run on Android

Install Bun 1.4.5, a supported Node.js LTS release, JDK 17, and Android Studio with Android SDK Platform 36. Configure the Android SDK and start an emulator or connect an Android phone with USB debugging enabled. For local builds, also install Android Build Tools 36.0.0, NDK 27.1.12297006, and CMake 3.22.1 from Android Studio if prompted.

```sh
bun install --frozen-lockfile
bun run android
```

MapLibre uses native code. Open the Expo development build installed by `bun run android`. Start the bundler again with `bun run start` when the development build is already installed.

To install a build without a development server, create an internal APK with your Expo account and Android signing configuration.

```sh
bunx eas-cli build --platform android --profile preview
```

Use the `production` profile for an Android App Bundle. Android Studio and Expo setup instructions are available in the [Expo development build guide](https://docs.expo.dev/develop/development-builds/introduction/) and [MapLibre Expo setup](https://maplibre.org/maplibre-react-native/docs/setup/expo/).

## Check the project

```sh
bun run check
bun run export:android
```

On Android, try **Mohon Terminal → Plaza Libertad** for a direct Route 09 ride and **Iloilo International Airport → Plaza Libertad** for a trip involving a transfer. Check that toggling the discount changes the jeepney fare and that the shuttle fare stays separate. On the Map tab, change styles, save a pin, and reopen the app to check that it persists. In Routes, search for `R09` and open the landmark photo and directions.

## Route data

The trip planner, geometry, and jeepney directory in `src/data/` were carried over from the Sakay Iloilo web project. Keep both copies aligned when updating the routes. The directory follows [LTFRB Circular 2023-036](https://naro.law.upd.edu.ph/issuances/1644) and the [Ilonggo Engineer route guide](https://ilonggoengineer.com/iloilocity-lptrp/) updated April 17, 2025.
