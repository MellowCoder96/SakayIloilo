import { coordinates, routePaths } from "./route-geometry";
import { nameOf, routes, stops, stopsIn, type Ride, type Route, type Stop } from "./transit";

export type Position = [longitude: number, latitude: number];
export type DrawnRoute = {
  id: string;
  route: Route;
  direction: string;
  color: string;
  lines: { coordinates: Position[]; approximate: boolean }[];
  dashed: boolean;
  animate: boolean;
};
export type MapStop = { stop: Stop; title?: string; number?: number };
export type Drawing = { lines: DrawnRoute[]; markers: MapStop[] };

const colors: Record<Route["id"], string> = {
  3: "#2b5cbc", 5: "#1e7650", 9: "#b74624", 10: "#8550a0",
  14: "#986113", 20: "#4c6a20", 21: "#ae3566", 24: "#107684",
  25: "#714f39", airport: "#1a537c",
};

export function stopPosition(stop: Stop): Position {
  const [latitude, longitude] = coordinates[stop];
  return [longitude, latitude];
}

function draw(route: Route, direction: string, stops: Stop[], settings: {
  color: string; dashed: boolean; animate: boolean;
}): DrawnRoute {
  const paths = routePaths[route.id]?.[direction];
  let last: Position[] | undefined;
  const lines: DrawnRoute["lines"] = [];
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1];
    const to = stops[i];
    const path = paths?.[from + ":" + to];
    if (!path) {
      lines.push({ coordinates: [stopPosition(from), stopPosition(to)], approximate: true });
      last = undefined;
      continue;
    }
    const points = path.map(([lat, lng]): Position => [lng, lat]);
    const end = last?.at(-1);
    // Join sequential road segments without drawing across a gap.
    if (last && end && Math.hypot(end[0] - points[0][0], end[1] - points[0][1]) < 0.00035) {
      last.push(...points);
    } else {
      last = points;
      lines.push({ coordinates: last, approximate: false });
    }
  }
  return { id: route.id + "-" + route.trips.findIndex(([heading]) => heading === direction), route, direction, lines, ...settings };
}

export function networkDrawing(route: Route | null, direction: number | null): Drawing {
  const lines = (route ? [route] : routes).flatMap((item) =>
    item.trips.flatMap(([heading, path], index) => {
      if (route && direction !== null && index !== direction) return [];
      const dashed = Boolean(route && direction === null && index === 1);
      return draw(item, heading, stopsIn(path), {
        dashed,
        color: dashed ? "#334155" : colors[item.id],
        animate: Boolean(route && !dashed),
      });
    }),
  );
  const markers: MapStop[] = route
    ? [...new Set(route.trips.filter((_, index) => direction === null || index === direction)
      .flatMap(([, path]) => stopsIn(path)))].map((stop) => ({ stop }))
    : [];
  return { lines, markers };
}

export function tripDrawing(rides: Ride[]): Drawing {
  const lines = rides.map((ride, index) =>
    draw(ride.route, ride.direction, [ride.from, ...ride.landmarks, ride.to], {
      color: index === 0 ? "#1e7650" : "#2b5cbc", dashed: false, animate: true,
    }),
  );
  const primary: MapStop[] = [
    { stop: rides[0].from, title: "Board near", number: 1 },
    ...rides.slice(0, -1).map((ride, index) => ({ stop: ride.to, title: "Transfer near", number: index + 2 })),
    { stop: rides.at(-1)!.to, title: "Get off near", number: rides.length + 1 },
  ];
  const intermediate = [...new Set(rides.flatMap((ride) => ride.landmarks))]
    .filter((stop) => !primary.some((marker) => marker.stop === stop))
    .map((stop) => ({ stop }));
  return { lines, markers: [...primary, ...intermediate] };
}

export const routeLabel = (route: Route) => route.label ?? "Route " + route.id;
export const routeSource = (route: Route) => route.source.startsWith("https://")
  ? route.source : "https://shemaegomez.com/" + route.source + "/";
export const landmarkMap = (stop: Stop) => "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent(nameOf(stop) + ", " + stops[stop][1] + ", Iloilo, Philippines");
export const routeColor = (route: Route) => colors[route.id];
