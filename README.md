# Sakay Iloilo

Sakay Iloilo helps commuters, students, tourists, and first-time riders choose the right jeepney or shuttle in Iloilo City, Philippines. It is available as a Next.js website and a React Native app for Android. [Open the web app](https://sakay-iloilo.arcaneecho4.chatgpt.site/)

## About

Choose a starting point and destination from **25 landmarks**. The planner covers **10 mapped routes**, including nine jeepney routes and one airport shuttle. It checks for direct rides first and looks for trips with one transfer when a direct ride is unavailable.

![Web trip planner showing Route 09 from Mohon Terminal to Plaza Libertad, with ride instructions and numbered map pins.](docs/images/trip-planner.png)

*Route 09 from Mohon Terminal to Plaza Libertad. The pins show where to board and get off.*

## Core features

- **Trip planner.** Compare up to three ride options. Each option shows the route number, signboard direction, and where to board, transfer, and get off.
- **Interactive map.** Follow colored route lines, numbered stop pins, and animated direction indicators. Pause the animation or switch between OpenStreetMap, CARTO, and OpenStreetMap 3D.
- **Route explorer.** View both directions and the landmark stops for the 10 mapped routes.
- **Jeepney directory.** Search 25 published Iloilo City jeepney routes by number, landmark, or older route name.
- **First-time rider guide.** Learn to read signboards, find loading areas, and say “Lugar lang” to ask the driver to stop.

On Android, trip planning, directory lookup, and the bundled route outline work without street tiles. Street maps and external source links require internet access.

## Repository layout

```text
sakay-iloilo/
├── README.md
├── apps/
│   ├── web/        # Next.js website and its bun.lock
│   └── mobile/     # Expo Android app and its bun.lock
└── docs/
    └── images/
        └── trip-planner.png
```

Install dependencies in each app directory using its own lockfile. Both projects use Bun 1.4.5 and support Node.js 22 LTS.

## Web app

The website uses Next.js, TypeScript, Tailwind CSS, shadcn/ui, MapLibre GL with mapcn components, and GSAP. From the repository root, run the following commands.

```sh
cd apps/web
bun install --frozen-lockfile
bun run dev
```

Open the local site at [http://localhost:3000](http://localhost:3000). From `apps/web`, use `bun run check` for TypeScript checks and `bun run build` to generate the static site in `out/`. Set your web host’s project directory to `apps/web` and its output directory to `out`.

## Android app

The Android app uses React Native, Expo, TypeScript, and MapLibre Native. Install JDK 17 and Android Studio with Android SDK Platform 36. Install Android Build Tools 35.0.0 and 36.0.0, NDK 27.1.12297006, and CMake 3.22.1 as needed for local builds. Start an Android emulator or connect a phone with USB debugging enabled.

From the repository root, run the following commands.

```sh
cd apps/mobile
bun install --frozen-lockfile
bun run android
```

MapLibre requires native code, so open the Expo development build installed by `bun run android`. Use `bun run start` to restart the development server once that build is installed. From `apps/mobile`, run `bun run check` for TypeScript checks and `bun run export:android` to verify the Android bundle export. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/) · [MapLibre Expo setup](https://maplibre.org/maplibre-react-native/docs/setup/expo/)

With your Expo project and Android signing configured, run EAS from `apps/mobile`. The preview profile creates an APK for internal testing. The production profile creates an Android App Bundle.

```sh
bunx eas-cli build --platform android --profile preview
bunx eas-cli build --platform android --profile production
```

## Verify a trip

- Plan **Mohon Terminal → Plaza Libertad** to check a direct Route 09 ride.
- Plan **Iloilo International Airport → Plaza Libertad** to check an itinerary with a transfer.
- Switch map styles and confirm that the trip and numbered stops stay visible. Search the directory for `R09` to check the route details.

## Route data and references

The web app keeps its transit data in `apps/web/lib/`. The mobile app keeps its copy in `apps/mobile/src/data/`. Update both copies when changing landmarks, routes, or map geometry.

The jeepney directory follows LTFRB Memorandum Circular 2023-036 and uses Ilonggo Engineer’s route guide updated April 17, 2025. Map paths are approximate. Confirm the signboard and loading area with the driver before boarding. [Approved LTFRB route plan](https://naro.law.upd.edu.ph/issuances/1644) · [Ilonggo Engineer route guide](https://ilonggoengineer.com/iloilocity-lptrp/)
