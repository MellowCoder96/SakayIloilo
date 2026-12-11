import { coordinates, routePaths } from "@/lib/route-geometry";
import type { Ride } from "@/lib/transit";

const earthRadiusKm = 6371;
const roadDetourFactor = 1.25;
const statutoryDiscount = 0.2;
const jeepneySpeedsKmh = { slow: 10, fast: 15 };
const shuttleSpeedsKmh = { slow: 22, fast: 32 };
const jeepneyWaitMinutes = { min: 5, max: 15 };

const fares = {
  traditional: { minimum: 13, succeedingKm: 1.8 },
  modernized: { minimum: 15, succeedingKm: 2.2 },
} as const;

export type TripEstimate = {
  distanceKm: number;
  minMinutes: number;
  maxMinutes: number;
  traditionalFare: number | null;
  modernizedFare: number | null;
  unpricedRideCount: number;
  hasApproximateDistance: boolean;
};

function haversineDistanceKm(
  [latitudeA, longitudeA]: readonly [number, number],
  [latitudeB, longitudeB]: readonly [number, number],
) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(latitudeB - latitudeA);
  const longitudeDelta = radians(longitudeB - longitudeA);
  const value = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(latitudeA)) * Math.cos(radians(latitudeB))
    * Math.sin(longitudeDelta / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function pathDistanceKm(path: readonly [number, number][]) {
  let distance = 0;
  for (let index = 1; index < path.length; index++) {
    distance += haversineDistanceKm(path[index - 1], path[index]);
  }
  return distance;
}

function rideDistanceKm(ride: Ride) {
  const path = routePaths[String(ride.route.id)]?.[ride.direction];
  const stops = [ride.from, ...ride.landmarks, ride.to];
  let distance = 0;
  let approximate = false;

  for (let index = 1; index < stops.length; index++) {
    const from = stops[index - 1];
    const to = stops[index];
    const segment = path?.[`${from}:${to}`];
    if (segment?.length) {
      distance += pathDistanceKm(segment);
    } else {
      distance += haversineDistanceKm(coordinates[from], coordinates[to]) * roadDetourFactor;
      approximate = true;
    }
  }

  return { distance, approximate };
}

function fareForDistance(distanceKm: number, minimum: number, succeedingKm: number) {
  const billedSucceedingKm = Math.ceil(Math.max(0, distanceKm - 4 - 1e-8));
  return minimum + billedSucceedingKm * succeedingKm;
}

function roundToCent(value: number) {
  return Math.round(value * 100) / 100;
}

export function estimateTrip(rides: Ride[], applyDiscount: boolean): TripEstimate {
  let distanceKm = 0;
  let minMinutes = 0;
  let maxMinutes = 0;
  let traditionalFare = 0;
  let modernizedFare = 0;
  let jeepneyRideCount = 0;
  let unpricedRideCount = 0;
  let hasApproximateDistance = false;

  for (const ride of rides) {
    const distance = rideDistanceKm(ride);
    distanceKm += distance.distance;
    hasApproximateDistance ||= distance.approximate;

    if (ride.route.vehicle === "shuttle van") {
      minMinutes += distance.distance / shuttleSpeedsKmh.fast * 60;
      maxMinutes += distance.distance / shuttleSpeedsKmh.slow * 60;
      unpricedRideCount++;
      continue;
    }

    minMinutes += distance.distance / jeepneySpeedsKmh.fast * 60
      + jeepneyWaitMinutes.min;
    maxMinutes += distance.distance / jeepneySpeedsKmh.slow * 60
      + jeepneyWaitMinutes.max;
    jeepneyRideCount++;

    const traditionalLegFare = fareForDistance(
      distance.distance,
      fares.traditional.minimum,
      fares.traditional.succeedingKm,
    );
    const modernizedLegFare = fareForDistance(
      distance.distance,
      fares.modernized.minimum,
      fares.modernized.succeedingKm,
    );
    traditionalFare += applyDiscount
      ? roundToCent(traditionalLegFare * (1 - statutoryDiscount))
      : traditionalLegFare;
    modernizedFare += applyDiscount
      ? roundToCent(modernizedLegFare * (1 - statutoryDiscount))
      : modernizedLegFare;
  }

  return {
    distanceKm,
    minMinutes: Math.max(1, Math.floor(minMinutes)),
    maxMinutes: Math.max(1, Math.ceil(maxMinutes)),
    traditionalFare: jeepneyRideCount ? traditionalFare : null,
    modernizedFare: jeepneyRideCount ? modernizedFare : null,
    unpricedRideCount,
    hasApproximateDistance,
  };
}
