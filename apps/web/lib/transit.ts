export type Stop = keyof typeof stops;
export type Route = {
  id: number | "airport";
  title: string;
  via: string;
  tone: string;
  source: string;
  label?: string;
  vehicle?: string;
  note?: string;
  trips: [direction: string, stops: string][];
};
export type Ride = { route: Route; direction: string; from: Stop; to: Stop; landmarks: Stop[] };

export const stops = {
  sm: ["SM City Iloilo", "Mandurriao", "sm mall"],
  festive: ["Festive Walk Transport Hub", "Mandurriao", "festive mall megaworld business park"],
  jaro: ["Jaro Plaza", "Jaro", "jaro cathedral"],
  molo: ["Molo Plaza", "Molo", "molo church mansion"],
  libertad: ["Plaza Libertad", "City Proper", "city hall downtown"],
  capitol: ["Iloilo Provincial Capitol", "City Proper", "casa real museo iloilo"],
  atrium: ["The Atrium", "City Proper", "atrium mall"],
  atria: ["Atria Park District", "Mandurriao", "seda qualimed"],
  upv: ["UP Visayas – Iloilo City Campus", "City Proper", "upv university philippines general luna"],
  rob: ["Robinsons Place Iloilo", "City Proper", "robinsons main rob main"],
  jaroRob: ["Robinsons Place Jaro", "Jaro", "rob jaro"],
  lapaz: ["La Paz Plaza", "La Paz", "lapaz"],
  market: ["La Paz Public Market", "La Paz", "lapaz market batchoy"],
  isatu: ["ISAT U", "La Paz", "isatu iloilo science and technology university"],
  gates: ["Central Philippine University", "Jaro", "cpu"],
  ungka: ["Ungka Terminal", "Jaro / Pavia", "itgsi"],
  pavia: ["Robinsons Place Pavia", "Pavia", "rob pavia"],
  tagbak: ["Tagbak Terminal", "Jaro", "tagbac citymall"],
  mohon: ["Mohon Terminal", "Villa Arevalo", "ceres mohon"],
  arevalo: ["Arevalo Plaza", "Villa Arevalo", "villa plaza"],
  mandurriao: ["Mandurriao Plaza", "Mandurriao", "mandurriao church"],
  hibao: ["Hibao-an Terminal", "Mandurriao", "hibaoan hibaon"],
  wvmc: ["Western Visayas Medical Center", "Mandurriao", "wvmc western hospital"],
  parola: ["Parola Wharf", "City Proper", "guimaras ferry parola"],
  airport: ["Iloilo International Airport", "Cabatuan", "airport ilo cia flight"]
};

export const landmarks: Partial<Record<Stop, string>> = {
  sm: "Use the designated stop at SM City along B. Aquino Avenue. Check the next landmark with the driver.",
  festive: "Ask at the Festive Walk Transport Hub in Iloilo Business Park.",
  jaro: "Use a designated stop around the plaza. Ask which side serves your direction.",
  molo: "Wait at the designated loading area near Molo Plaza.",
  libertad: "Use a designated loading area near City Hall or the plaza.",
  upv: "Use the stop for the city campus at General Luna or Infante. Confirm the side with the driver.",
  airport: "Ask airport staff for the current shuttle loading area outside arrivals."
};

export const routes: Route[] = [
  { id: 5, title: "Festive Walk – City Proper", via: "via SM City and B. Aquino Avenue", tone: "green", source: "festive-sm-city-jeepney-route", trips: [
    ["City Proper / Plaza Libertad", "festive sm upv atrium libertad"],
    ["Festive Walk / Megaworld", "libertad rob upv sm atria festive"]
  ] },
  { id: 21, title: "Tagbak – Festive Walk", via: "via Jaro, SM City and Atria", tone: "gold", source: "tagbak-festive-jeepney-route", trips: [
    ["Festive Walk / SM City", "tagbak jaro sm upv atria festive"],
    ["Tagbak / Buntatala", "festive jaro tagbak"]
  ] },
  { id: 9, title: "Mohon – City Proper", via: "via Molo and General Luna", tone: "blue", source: "mohon-infante-jeepney-route", trips: [
    ["City Proper / Infante", "mohon arevalo molo upv atrium libertad"],
    ["Mohon / Villa", "libertad rob molo arevalo mohon"]
  ] },
  { id: 3, title: "Ungka – City Proper", via: "via CPU and Jaro", tone: "blue", source: "ungka-cpu-jeepney-route", trips: [
    ["City Proper / CPU", "pavia ungka gates jaro jaroRob capitol atrium libertad parola"],
    ["Ungka / CPU", "parola capitol market jaro gates ungka pavia"]
  ] },
  { id: 10, title: "Tagbak – City Proper", via: "via Jaro and the Provincial Capitol", tone: "green", source: "tagbak-city-proper-jeepney-route", trips: [
    ["City Proper", "tagbak jaro capitol atrium rob libertad"],
    ["Tagbak / Buntatala", "libertad atrium jaro tagbak"]
  ] },
  { id: 14, title: "Hibao-an – Jaro", via: "via Festive Walk and Aquino Avenue", tone: "gold", source: "hibao-an-jaro-jeepney-route", note: "Ask whether this vehicle will enter the Festive Walk area.", trips: [
    ["Jaro / Mandurriao", "hibao mandurriao wvmc festive sm jaro"],
    ["Hibao-an / Mandurriao", "jaro wvmc hibao"]
  ] },
  { id: 20, title: "Mohon – Jaro", via: "via So-oc, Festive Walk and ISAT U", tone: "blue", source: "villa-jaro-jeepney-route", note: "Ask whether this vehicle will enter the Festive Walk hub.", trips: [
    ["Jaro / ISAT U via So-oc", "mohon arevalo mandurriao festive jaro isatu"],
    ["Mohon / Villa via So-oc", "isatu jaro festive mandurriao arevalo mohon"]
  ] },
  { id: 24, title: "La Paz – Festive Walk", via: "via Nabitasan and SM City", tone: "green", source: "la-paz-festive-jeepney-route", trips: [
    ["Festive Walk / Nabitasan", "lapaz isatu sm atria festive"],
    ["La Paz / Nabitasan", "festive capitol atrium lapaz"]
  ] },
  { id: "airport", label: "Airport shuttle", vehicle: "shuttle van", title: "Iloilo Airport – SM City", via: "Shared van between the airport and SM City", tone: "blue", source: "https://philippines.travel/destinations/iloilo/index", note: "Ask the dispatcher to confirm the fare and next departure. Availability varies.", trips: [
    ["SM City Iloilo", "airport sm"],
    ["Iloilo International Airport", "sm airport"]
  ] },
  { id: 25, title: "Molo – City Proper", via: "via General Luna and Baluarte", tone: "gold", source: "molo-baluarte-derecho-jeepney-route", note: "Confirm the Baluarte Derecho signboard with the driver.", trips: [
    ["City Proper / Baluarte Derecho", "molo upv atrium libertad"],
    ["Molo / Baluarte Derecho", "libertad rob molo"]
  ] }
];

export const nameOf = (stop: Stop) => stops[stop][0];
export const stopsIn = (path: string) => path.split(" ") as Stop[];

function fromStop(origin: Stop): Ride[] {
  const rides: Ride[] = [];
  for (const route of routes) {
    for (const [direction, orderedStops] of route.trips) {
      const path = stopsIn(orderedStops);
      const start = path.indexOf(origin);
      if (start === -1) continue;
      for (let end = start + 1; end < path.length; end++) {
        rides.push({ route, direction, from: origin, to: path[end], landmarks: path.slice(start + 1, end) });
      }
    }
  }
  return rides;
}

export function findRides(origin: Stop, destination: Stop, preferredRoute?: Route["id"]): Ride[][] {
  if (!stops[origin] || !stops[destination] || origin === destination) return [];
  const firstRides = fromStop(origin);
  const direct = firstRides.filter((ride) => ride.to === destination).map((ride) => [ride]);
  let candidates = direct;
  if (!direct.length) {
    candidates = firstRides.flatMap((first) => fromStop(first.to)
      .filter((second) => second.to === destination && first.route.id !== second.route.id && !second.landmarks.includes(origin))
      .map((second) => [first, second]));
  }
  candidates.sort((a, b) => a.reduce((sum, ride) => sum + ride.landmarks.length, 0) -
    b.reduce((sum, ride) => sum + ride.landmarks.length, 0));
  if (preferredRoute !== undefined) {
    candidates.sort((a, b) => Number(b[0].route.id === preferredRoute) - Number(a[0].route.id === preferredRoute));
  }
  const seen = new Set();
  return candidates.filter((rides) => {
    const key = rides.map((ride) => ride.route.id).join("-");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3);
}
