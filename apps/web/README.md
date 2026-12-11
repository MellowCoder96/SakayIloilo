# Sakay Iloilo

Sakay Iloilo helps commuters, students, tourists, and first-time riders figure out which jeepney or shuttle to take around Iloilo City, Philippines. [Open Sakay Iloilo](https://sakay-iloilo-ten.vercel.app/)

## About

Plan a trip by choosing two of **25 predefined landmarks**, such as plazas, malls, schools, and terminals. The planner covers **10 mapped routes** (9 jeepney routes and 1 airport shuttle). It prioritizes direct rides and looks for trips with one transfer when a direct ride is unavailable.

The app helps riders make decisions before boarding. Each trip shows which vehicle signboard to look for, where to board or transfer, and which landmark to watch for when getting off.

## Trip Planner and Route Map

![Sakay Iloilo trip planner showing a direct Route 09 jeepney ride from Mohon Terminal to Plaza Libertad, with boarding instructions and numbered map pins.](docs/images/trip-planner.png)

*A direct Route 09 ride from Mohon Terminal to Plaza Libertad. The numbered pins mark where to board and get off.*

## Core Features

- **Trip Planner.** Search for your origin and destination by landmark and compare up to three suggested rides.
- **Step-by-Step Ride Instructions.** See your loading area, route number, signboard direction, transfer point if needed, and drop-off landmark.
- **Interactive Route Map.** Follow the selected trip using colored route lines, numbered pins, and animated dashes that show travel direction. Pause or resume the animation from the map controls.
- **Live Location.** Select the crosshair on the map to start GPS updates. The map centers on your first position, then the blue dot moves as your location changes. Stop from the same control. The browser pauses updates when the tab is hidden. Location permission and HTTPS are required, with localhost supported for development.
- **Route Explorer.** Browse all 10 mapped routes and view their landmark stops in either direction.
- **Three Map Styles.** Switch between OpenStreetMap, CARTO, and OpenStreetMap 3D while keeping your selected route in view.
- **Jeepney Directory.** Search 25 published Iloilo City jeepney routes by route number, landmark, or older route name. Open a route to see its key landmarks and source.
- **First-Time Rider Guide.** Learn how to read a jeepney signboard, find a designated loading area, and say “Lugar lang” to ask the driver to stop.

## Run Locally

Use Node.js 20.9 or later and Bun 1.4.5, the version listed in `package.json`. Run these commands from the project root.

```bash
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `bun run check` to check TypeScript and `bun run build` to generate the production site in `out/`.

The app uses Next.js, TypeScript, Tailwind CSS, shadcn/ui, MapLibre GL with mapcn components, and GSAP.

## Route References

The jeepney directory follows the 25 routes in LTFRB Memorandum Circular 2023-036 and uses the Ilonggo Engineer guide updated April 17, 2025. Map paths are approximate. Confirm the signboard and loading area before boarding. [LTFRB route plan](https://naro.law.upd.edu.ph/issuances/1644) · [Ilonggo Engineer route guide](https://ilonggoengineer.com/iloilocity-lptrp/)
