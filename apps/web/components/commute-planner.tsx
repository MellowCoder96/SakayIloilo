import dynamic from "next/dynamic";
import {
  ArrowDownUp,
  ArrowRight,
  Bookmark,
  BookOpen,
  BusFront,
  Check,
  ChevronsUpDown,
  CircleDot,
  ExternalLink,
  LocateFixed,
  MapPin,
  Maximize,
  Navigation,
  Pause,
  Play,
  Route as RouteIcon,
  Search,
  Star,
  X,
} from "lucide-react";
import gsap from "gsap";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MapLoading } from "@/components/map-loading";
import { JeepneyDirectory } from "@/components/jeepney-directory";
import {
  findRides,
  landmarks,
  nameOf,
  routes,
  stops,
  type Ride,
  type Route,
  type Stop,
} from "@/lib/transit";
import { basemaps, type Basemap } from "@/lib/basemaps";
import {
  jeepneyDirectory,
  jeepneyNumber,
  jeepneySource,
} from "@/lib/jeepney-directory";
import {
  landmarkMap,
  networkDrawing,
  routeColor,
  routeLabel,
  routeSource,
  tripDrawing,
} from "@/lib/map-data";
import Image from "next/image";
import {
  isUserMapPin,
  maxPinTextLength,
  maxUserPins,
  userPinTypes,
  userPinsStorageKey,
  type PinCoordinates,
  type UserMapPin,
  type UserPinType,
} from "@/lib/map-pins";
import { estimateTrip } from "@/lib/trip-estimates";

const CommuteMap = dynamic(() => import("@/components/commute-map"), {
  ssr: false,
  loading: () => (
    <div className="map-viewport">
      <MapLoading />
    </div>
  ),
});

const places = (Object.keys(stops) as Stop[]).sort((a, b) =>
  nameOf(a).localeCompare(nameOf(b)),
);
const popularStops: Stop[] = ["sm", "jaro", "molo", "festive"];
const modeItems = [
  { value: "explore", label: "Explore routes" },
  { value: "trip", label: "Your trip" },
];
const userPinIcons = { place: MapPin, favorite: Star, bookmark: Bookmark };
type PinDraft = PinCoordinates & { id?: string };

function LandmarkPicker({
  label,
  value,
  from,
  invalid,
  onChange,
}: {
  label: string;
  value: Stop | null;
  from?: boolean;
  invalid?: boolean;
  onChange: (stop: Stop) => void;
}) {
  const [open, setOpen] = useState(false);
  const Icon = from ? CircleDot : MapPin;
  return (
    <div className="landmark-picker">
      <span className="field-label">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className="landmark-trigger"
            />
          }
          aria-label={
            label + ": " + (value ? nameOf(value) : "Choose a landmark")
          }
          aria-invalid={invalid || undefined}
        >
          <Icon className={from ? "start-icon" : "end-icon"} />
          <span>
            {value
              ? nameOf(value)
              : from
                ? "Choose starting point"
                : "Choose destination"}
          </span>
          <ChevronsUpDown className="picker-chevron" />
        </PopoverTrigger>
        <PopoverContent className="landmark-popover" align="start" initialFocus>
          <Command label={label + " landmarks"} className="landmark-command">
            <CommandInput placeholder="Search landmarks…" autoFocus />
            <CommandList className="landmark-list">
              <CommandEmpty>No matching landmarks.</CommandEmpty>
              {places.map((stop) => (
                <CommandItem
                  key={stop}
                  value={stop}
                  keywords={stops[stop]}
                  onSelect={() => {
                    onChange(stop);
                    setOpen(false);
                  }}
                >
                  <MapPin />
                  <span>
                    {nameOf(stop)} <small>{stops[stop][1]}</small>
                  </span>
                  {stop === value && <Check className="ml-auto" />}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function RouteStep({
  ride,
  index,
  total,
}: {
  ride: Ride;
  index: number;
  total: number;
}) {
  const jeepney = jeepneyDirectory.find(
    (entry) => entry.number === ride.route.id,
  );
  const checkpoints = [...ride.landmarks.slice(-2), ride.to];
  const loading =
    ride.route.id === "airport" && ride.from === "sm"
      ? "Ask for the airport van at the SM City transport terminal."
      : (landmarks[ride.from] ??
        "Use a designated loading area near this landmark.");
  const boardingQuestion =
    ride.route.vehicle === "shuttle van"
      ? `Does this shuttle go to ${nameOf(ride.to)}?`
      : `Maagi ka sa ${nameOf(ride.to)}?`;
  const dropOffRequest =
    ride.route.vehicle === "shuttle van"
      ? `Please let me off at ${nameOf(ride.to)}.`
      : `Lugar lang, ${nameOf(ride.to)}.`;

  return (
    <li className="ride-step">
      <Badge variant="secondary">
        {jeepney
          ? "Route " + jeepneyNumber(jeepney.number) + " · Jeepney"
          : routeLabel(ride.route)}
      </Badge>
      <h4>
        {index + 1}. Take the {ride.route.vehicle ?? "jeepney"} toward{" "}
        {ride.direction}
      </h4>
      <div className="ride-guidance-block">
        <strong>What to board</strong>
        <p>
          <strong>Route name:</strong> {jeepney ? jeepney.name : ride.route.title}
        </p>
        <p>
          <strong>Destination sign:</strong> “{ride.direction}”
        </p>
      </div>
      <p>
        <strong>Board near {nameOf(ride.from)}.</strong> {loading}
      </p>
      <div className="ride-landmark-guide">
        <strong>Landmarks to watch for, in order</strong>
        <ol>
          {checkpoints.map((stop, checkpointIndex) => (
            <li
              key={stop}
              className={stop === ride.to ? "destination" : undefined}
            >
              <span className="ride-checkpoint-number">
                {checkpointIndex + 1}
              </span>
              <span>
                {nameOf(stop)}
                {stop === ride.to && (
                  <small>
                    {index < total - 1 ? "Transfer here" : "Your destination"} ·{" "}
                    {stops[stop][1]}
                  </small>
                )}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="ride-driver-scripts">
        <p>
          <strong>Confirm before boarding:</strong>{" "}
          <span>“{boardingQuestion}”</span>
        </p>
        <p>
          <strong>As you approach {nameOf(ride.to)}, say:</strong>{" "}
          <span>“{dropOffRequest}”</span>
        </p>
      </div>
      {ride.route.note && (
        <p className="ride-route-note">
          <strong>Route note:</strong> {ride.route.note}
        </p>
      )}
      <div className="source-row">
        <a target="_blank" rel="noopener" href={landmarkMap(ride.from)}>
          Boarding landmark <ExternalLink />
        </a>
        <a target="_blank" rel="noopener" href={landmarkMap(ride.to)}>
          Drop-off landmark <ExternalLink />
        </a>
        <a
          target="_blank"
          rel="noopener"
          href={
            jeepney ? jeepneySource(jeepney.number) : routeSource(ride.route)
          }
        >
          {jeepney ? "Published jeepney route" : "Service information"}{" "}
          <ExternalLink />
        </a>
      </div>
    </li>
  );
}

function TripEstimates({ rides }: { rides: Ride[] }) {
  const [applyDiscount, setApplyDiscount] = useState(false);
  const estimate = useMemo(
    () => estimateTrip(rides, applyDiscount),
    [rides, applyDiscount],
  );
  const hasJeepneyFare =
    estimate.traditionalFare !== null && estimate.modernizedFare !== null;

  return (
    <section
      className="trip-estimates"
      aria-label="Fare and travel-time estimates"
    >
      <div className="trip-estimates-heading">
        <div>
          <h4>Fare &amp; travel-time estimate</h4>
          <p>Approximate · per passenger</p>
        </div>
        <span className="estimate-tag">ESTIMATE</span>
      </div>
      <div className="trip-estimate-metrics">
        <div>
          <span>Travel time</span>
          <strong>
            {estimate.minMinutes}–{estimate.maxMinutes} min
          </strong>
        </div>
        <div>
          <span>Road distance</span>
          <strong>~{estimate.distanceKm.toFixed(1)} km</strong>
        </div>
      </div>
      {estimate.traditionalFare !== null && estimate.modernizedFare !== null ? (
        <>
          <div className="fare-estimate-heading">
            <strong>
              {estimate.unpricedRideCount
                ? "Jeepney fare portion"
                : "Estimated jeepney fare"}
            </strong>
            {rides.length > 1 && (
              <span>Each boarding is charged separately</span>
            )}
          </div>
          <div className="fare-estimate-options">
            <div>
              <span>Traditional jeepney</span>
              <strong>₱{estimate.traditionalFare.toFixed(2)}</strong>
            </div>
            <div>
              <span>Modernized jeepney</span>
              <strong>₱{estimate.modernizedFare.toFixed(2)}</strong>
            </div>
          </div>
          {estimate.unpricedRideCount > 0 && (
            <p className="unpriced-fare">
              Airport shuttle fare is not included. Confirm it with the
              dispatcher.
            </p>
          )}
          <label className="discount-toggle">
            <input
              type="checkbox"
              checked={applyDiscount}
              onChange={(event) => setApplyDiscount(event.target.checked)}
            />
            Apply 20% statutory discount (student, senior citizen, or PWD)
          </label>
        </>
      ) : (
        <p className="unpriced-fare">
          Airport shuttle fare varies by operator and is not included. Confirm
          it with the dispatcher.
        </p>
      )}
      <p className="trip-estimate-note">
        {hasJeepneyFare && (
          <>
            Fares use the current ₱13/₱15 base rates in the supplied table; the
            ₱14/₱17 increase marked suspended is not applied. Each succeeding km
            costs ₱1.80/₱2.20, with partial kilometres rounded up.{" "}
          </>
        )}
        Time uses mapped route distance at 10–15 km/h for jeepneys and 22–32
        km/h for shuttle vans, plus a 5–15 minute wait allowance per jeepney
        boarding. Shuttle dispatch waits and live traffic are not included.
        {estimate.hasApproximateDistance &&
          " Some road segments use an approximate distance."}{" "}
        Confirm the fare and wait with the operator.
      </p>
    </section>
  );
}

type Trip = { from: Stop; to: Stop; options: Ride[][] };
const guide = [
  [
    "Read the signboard",
    "Match the route number and direction. Ask “Maagi ka sa …?” to check if the jeepney passes your stop.",
  ],
  [
    "Use a loading area",
    "Wait at a designated jeepney stop or terminal. For loop routes, ask the driver which way the vehicle is headed.",
  ],
  [
    "Ask to get off",
    "Tell the driver your stop when you board. As you approach it, say “Lugar lang” to request a stop.",
  ],
];

export function CommutePlanner({ onReady }: { onReady: () => void }) {
  const [from, setFrom] = useState<Stop | null>(null);
  const [to, setTo] = useState<Stop | null>(null);
  const [error, setError] = useState("");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [option, setOption] = useState(0);
  const [mode, setMode] = useState<"explore" | "trip">("explore");
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(routes[0]);
  const [direction, setDirection] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [fitRequest, setFitRequest] = useState(0);
  const [mapAvailable, setMapAvailable] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const markMapReady = useCallback(() => setMapReady(true), []);
  const [basemap, setBasemap] = useState<Basemap>("osm-3d");
  const [userPins, setUserPins] = useState<UserMapPin[]>([]);
  const [pinsReady, setPinsReady] = useState(false);
  const [pinError, setPinError] = useState("");
  const [pinFormError, setPinFormError] = useState("");
  const [placingPin, setPlacingPin] = useState(false);
  const [pinDraft, setPinDraft] = useState<PinDraft | null>(null);
  const [pinType, setPinType] = useState<UserPinType>("place");
  const [pinText, setPinText] = useState("");
  const shell = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(userPinsStorageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (!Array.isArray(parsed))
          throw new Error("Saved pins must be a list.");
        const validPins = parsed.filter(isUserMapPin);
        setUserPins(validPins.slice(0, maxUserPins));
        if (validPins.length !== parsed.length || parsed.length > maxUserPins) {
          setPinError(
            "Some saved pins were skipped because they were invalid or exceeded the 50-pin limit.",
          );
        }
      }
    } catch {
      setPinError(
        "Saved pins could not be loaded from this browser. Check browser storage and reload to try again.",
      );
    } finally {
      setPinsReady(true);
    }
  }, []);

  useEffect(() => {
    if (pinsReady && (mapReady || !mapAvailable)) onReady();
  }, [pinsReady, mapReady, mapAvailable, onReady]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onPreference = () => setPlaying(!media.matches);
    onPreference();
    media.addEventListener("change", onPreference);
    const animation = gsap.matchMedia();
    animation.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        gsap.from("[data-enter]", {
          opacity: 0,
          y: 14,
          duration: 0.66,
          ease: "power2.out",
          stagger: 0.07,
          clearProps: "opacity,transform",
        });
      },
      shell,
    );
    return () => {
      animation.revert();
      media.removeEventListener("change", onPreference);
    };
  }, []);

  useEffect(() => {
    if (!trip || !results.current) return;
    const region = results.current;
    region.focus({ preventScroll: true });
    const motion = !window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches;
    region.scrollIntoView({
      block: "nearest",
      behavior: motion ? "smooth" : "instant",
    });
    if (!motion) return;
    const tween = gsap.fromTo(
      region,
      { opacity: 0.35, y: 8 },
      {
        opacity: 1,
        y: 0,
        duration: 0.34,
        ease: "power2.out",
        clearProps: "opacity,transform",
      },
    );
    return () => {
      tween.revert();
    };
  }, [trip]);

  const pickRoute = useCallback((route: Route | null) => {
    setMode("explore");
    setSelectedRoute(route);
    setDirection(null);
  }, []);

  const persistPins = useCallback((nextPins: UserMapPin[]) => {
    try {
      window.localStorage.setItem(userPinsStorageKey, JSON.stringify(nextPins));
      setUserPins(nextPins);
      setPinError("");
      return true;
    } catch {
      setPinError(
        "Map pins could not be saved. Check browser storage and try again.",
      );
      return false;
    }
  }, []);

  const openNewPin = useCallback(
    ({ longitude, latitude }: PinCoordinates) => {
      if (userPins.length >= maxUserPins) {
        setPinError(
          "You have reached the 50-pin limit. Remove a saved pin before adding another.",
        );
        setPlacingPin(false);
        return;
      }
      setPinDraft({ longitude, latitude });
      setPinText("");
      setPinFormError("");
      setPlacingPin(false);
    },
    [userPins.length],
  );

  const openExistingPin = useCallback((pin: UserMapPin) => {
    setPinDraft({
      id: pin.id,
      longitude: pin.longitude,
      latitude: pin.latitude,
    });
    setPinType(pin.type);
    setPinText(pin.text);
    setPinFormError("");
    setPlacingPin(false);
  }, []);

  const removePin = useCallback(
    (id: string) => {
      persistPins(userPins.filter((pin) => pin.id !== id));
    },
    [userPins, persistPins],
  );

  function togglePinPlacement() {
    if (placingPin) {
      setPlacingPin(false);
      return;
    }
    if (userPins.length >= maxUserPins) {
      setPinError(
        "You have reached the 50-pin limit. Remove a saved pin before adding another.",
      );
      return;
    }
    setPinError("");
    setPlacingPin(true);
  }

  function closePinEditor() {
    setPinDraft(null);
    setPinText("");
    setPinFormError("");
  }

  function savePin(event: ChangeEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pinDraft) return;
    const text = pinText.trim();
    if (!text) {
      setPinFormError("Add a short note before saving this pin.");
      return;
    }
    if (text.length > maxPinTextLength) {
      setPinFormError(`Pin notes can be up to ${maxPinTextLength} characters.`);
      return;
    }
    if (!pinDraft.id && userPins.length >= maxUserPins) {
      setPinFormError(
        "You have reached the 50-pin limit. Remove a saved pin before adding another.",
      );
      return;
    }
    if (pinDraft.id && !userPins.some((pin) => pin.id === pinDraft.id)) {
      setPinFormError(
        "This pin no longer exists. Close this dialog and try again.",
      );
      return;
    }

    const pin: UserMapPin = {
      id: pinDraft.id ?? crypto.randomUUID(),
      longitude: pinDraft.longitude,
      latitude: pinDraft.latitude,
      type: pinType,
      text,
    };
    const nextPins = pinDraft.id
      ? userPins.map((existing) => (existing.id === pin.id ? pin : existing))
      : [...userPins, pin];
    if (persistPins(nextPins)) closePinEditor();
    else
      setPinFormError(
        "Map pins could not be saved. Check browser storage and try again.",
      );
  }

  function plan(
    origin: Stop | null,
    destination: Stop | null,
    preferred?: Route["id"],
  ) {
    if (!origin || !destination) {
      setError(origin ? "Choose a destination." : "Choose a starting point.");
      return;
    }
    if (origin === destination) {
      setError("Choose two different landmarks.");
      return;
    }
    const options = findRides(origin, destination, preferred);
    setFrom(origin);
    setTo(destination);
    setError("");
    setOption(0);
    setTrip({ from: origin, to: destination, options });
    setMode(options.length ? "trip" : "explore");
  }

  function submit(event: ChangeEvent<HTMLFormElement>) {
    event.preventDefault();
    plan(from, to);
  }

  const activeRide = mode === "trip" ? trip?.options[option] : undefined;
  const drawing = useMemo(
    () =>
      activeRide
        ? tripDrawing(activeRide)
        : networkDrawing(selectedRoute, direction),
    [activeRide, selectedRoute, direction],
  );
  const showMotion = drawing.lines.some((line) => line.animate);

  return (
    <div ref={shell}>
      <a className="skip-link" href="#planner">
        Skip to trip planner
      </a>
      <header className="topbar" id="top">
        <div className="wrap top-inner">
          <a className="brand" href="#top">
            <span className="brand-icon">
              <Image
                src="/icon.jpg"
                alt="sakay_iloilo_logo"
                width={40}
                height={40}
                unoptimized
              />
            </span>
            Sakay <b>Iloilo</b>
          </a>
          <nav aria-label="Main navigation">
            <a href="#planner">Trip planner</a>
            <a href="#routes" onClick={() => setMode("explore")}>
              Explore routes
            </a>
            <a href="#jeepneys">Jeepneys</a>
            <a href="#guide">Ride guide</a>
          </nav>
          <span className="top-location">
            <MapPin /> Iloilo City, PH
          </span>
        </div>
      </header>

      <main className="wrap">
        <section className="hero" aria-labelledby="hero-title">
          <div aria-hidden="true" className="hero-image" />
          <div className="hero-copy">
            <span data-enter className="hero-label">
              <MapPin /> ILOILO CITY, PHILIPPINES
            </span>
            <h1 data-enter id="hero-title">
              Ano sakyan ko<span>?</span>
            </h1>
            <p data-enter>
              Find the right jeepney or shuttle, follow your route, and know
              where to get off.
            </p>
          </div>
        </section>

        <div className="workspace" data-enter>
          <Card
            className="planner-card"
            id="planner"
            aria-labelledby="planner-title"
          >
            <div className="panel-title">
              <span className="panel-icon">
                <RouteIcon />
              </span>
              <div>
                <h2 id="planner-title">Plan your ride</h2>
                <p>Choose two landmarks to get started.</p>
              </div>
            </div>
            <form onSubmit={submit} className="trip-form">
              <LandmarkPicker
                label="From"
                value={from}
                from
                invalid={Boolean(error && !from)}
                onChange={(stop) => {
                  setFrom(stop);
                  setError("");
                }}
              />
              <LandmarkPicker
                label="To"
                value={to}
                invalid={Boolean(error && (!to || from === to))}
                onChange={(stop) => {
                  setTo(stop);
                  setError("");
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="swap-button"
                aria-label="Swap origin and destination"
                title="Swap origin and destination"
                onClick={() => {
                  setFrom(to);
                  setTo(from);
                  setError("");
                  if (trip && from && to) plan(to, from);
                }}
              >
                <ArrowDownUp />
              </Button>
              <Button type="submit" className="plan-button">
                <Search /> Find my ride <ArrowRight className="plan-arrow" />
              </Button>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
            </form>
            <div className="popular-stops">
              <span>Popular stops</span>
              <div>
                {popularStops.map((stop) => (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    key={stop}
                    onClick={() => {
                      if (from) setTo(stop);
                      else setFrom(stop);
                      setError("");
                    }}
                  >
                    {stop === "festive" ? "Festive Walk" : nameOf(stop)}
                  </Button>
                ))}
              </div>
            </div>
            {trip && (
              <section
                className="results"
                tabIndex={-1}
                ref={results}
                aria-label="Trip results"
              >
                <h3>Your ride options</h3>
                <p className="trip-summary">
                  {nameOf(trip.from)} <ArrowRight /> {nameOf(trip.to)}
                </p>
                {trip.options.length ? (
                  <>
                    <div className="options" aria-label="Ride options">
                      {trip.options.map((item, index) => (
                        <Button
                          key={index}
                          type="button"
                          size="sm"
                          variant={index === option ? "secondary" : "outline"}
                          aria-pressed={index === option}
                          onClick={() => {
                            setOption(index);
                            setMode("trip");
                          }}
                        >
                          {item
                            .map((ride) => routeLabel(ride.route))
                            .join(" → ")}
                        </Button>
                      ))}
                    </div>
                    <TripEstimates rides={trip.options[option]} />
                    <p className="transfer-label">
                      {trip.options[option].length === 1
                        ? "Direct ride"
                        : "Transfer near " + nameOf(trip.options[option][0].to)}
                    </p>
                    <ol className="ride-steps">
                      {trip.options[option].map((ride, index, all) => (
                        <RouteStep
                          key={ride.route.id}
                          ride={ride}
                          index={index}
                          total={all.length}
                        />
                      ))}
                    </ol>
                  </>
                ) : (
                  <p className="empty-trip">
                    No public transport match in our guide. Ask at a local
                    terminal or show a metered taxi driver your destination.{" "}
                    <a
                      href={landmarkMap(trip.to)}
                      target="_blank"
                      rel="noopener"
                    >
                      Open destination in Maps
                    </a>
                  </p>
                )}
              </section>
            )}
          </Card>

          <Card
            className="map-card"
            id="routes"
            aria-labelledby="route-map-title"
          >
            <div className="map-header">
              <div className="panel-title">
                <span className="panel-icon">
                  <Navigation />
                </span>
                <div>
                  <h2 id="route-map-title">Iloilo route map</h2>
                  <p aria-live="polite">
                    {activeRide
                      ? nameOf(activeRide[0].from) +
                        " → " +
                        nameOf(activeRide.at(-1)!.to)
                      : selectedRoute
                        ? routeLabel(selectedRoute) +
                          " · " +
                          selectedRoute.title
                        : routes.length + " mapped routes"}
                  </p>
                </div>
              </div>
              {mapAvailable && (
                <div className="map-actions">
                  {showMotion && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setPlaying(!playing)}
                    >
                      {playing ? <Pause /> : <Play />}{" "}
                      {playing ? "Pause" : "Play"} animation
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    title="Fit route"
                    aria-label="Fit route"
                    onClick={() => setFitRequest((count) => count + 1)}
                  >
                    <Maximize />
                  </Button>
                </div>
              )}
            </div>
            <div className="map-filters">
              {mapAvailable && (
                <Select
                  value={basemap}
                  onValueChange={(value) => {
                    const next = basemaps.find((item) => item.id === value);
                    if (next) setBasemap(next.id);
                  }}
                >
                  <SelectTrigger
                    aria-label="Map style"
                    className="basemap-select"
                  >
                    <span>Map style</span>
                    <SelectValue>
                      {basemaps.find((item) => item.id === basemap)?.label}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {basemaps.map(({ id, label }) => (
                      <SelectItem key={id} value={id}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {trip?.options.length ? (
                <div className="map-mode" role="group" aria-label="Map view">
                  {modeItems.map((item) => (
                    <Button
                      key={item.value}
                      size="sm"
                      type="button"
                      variant={mode === item.value ? "secondary" : "ghost"}
                      aria-pressed={mode === item.value}
                      onClick={() => setMode(item.value as typeof mode)}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              ) : null}
              {mode === "explore" && (
                <>
                  <Select
                    value={
                      selectedRoute === null ? "all" : String(selectedRoute.id)
                    }
                    onValueChange={(value) =>
                      pickRoute(
                        routes.find((route) => String(route.id) === value) ??
                          null,
                      )
                    }
                  >
                    <SelectTrigger
                      aria-label="Choose a route"
                      className="route-select"
                    >
                      <SelectValue>
                        {selectedRoute
                          ? routeLabel(selectedRoute)
                          : "All mapped routes"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent
                      className="w-min"
                      alignItemWithTrigger={false}
                    >
                      <SelectItem value="all">All mapped routes</SelectItem>
                      {routes.map((route) => (
                        <SelectItem key={route.id} value={String(route.id)}>
                          {routeLabel(route)} · {route.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedRoute && (
                    <Select
                      value={direction === null ? "both" : String(direction)}
                      onValueChange={(value) =>
                        setDirection(
                          value === null || value === "both"
                            ? null
                            : Number(value),
                        )
                      }
                    >
                      <SelectTrigger
                        aria-label="Direction"
                        className="direction-select"
                      >
                        <SelectValue>
                          {direction === null
                            ? "Both directions"
                            : "Toward " + selectedRoute.trips[direction][0]}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent
                        className="w-min"
                        alignItemWithTrigger={false}
                      >
                        <SelectItem value="both">Both directions</SelectItem>
                        {selectedRoute.trips.map(([heading], index) => (
                          <SelectItem key={heading} value={String(index)}>
                            Toward {heading}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </>
              )}
            </div>
            <div className="personal-pin-tools">
              <div className="personal-pin-tools-heading">
                <div>
                  <strong>My map pins</strong>
                  <small>Save places with a short note.</small>
                </div>
                <span aria-live="polite">
                  {pinsReady
                    ? `${userPins.length} / ${maxUserPins} saved`
                    : "Loading saved pins…"}
                </span>
              </div>
              <Button
                type="button"
                variant={placingPin ? "secondary" : "outline"}
                className="personal-pin-add"
                aria-pressed={placingPin}
                disabled={
                  !pinsReady || !mapAvailable || userPins.length >= maxUserPins
                }
                onClick={togglePinPlacement}
              >
                {placingPin ? <X /> : <MapPin />}
                {placingPin ? "Cancel placement" : "Add a pin"}
              </Button>
              {placingPin && (
                <p className="pin-placement-hint" role="status">
                  Click anywhere on the map to place your pin.
                </p>
              )}
              {pinsReady && userPins.length >= maxUserPins && (
                <p className="pin-placement-hint">
                  Pin limit reached. Remove a saved pin to add another.
                </p>
              )}
              {pinError && (
                <p className="pin-error" role="alert">
                  {pinError}
                </p>
              )}
            </div>
            <CommuteMap
              basemap={basemap}
              drawing={drawing}
              playing={playing && showMotion}
              fitRequest={fitRequest}
              selectedFrom={from}
              selectedTo={to}
              userPins={userPins}
              placingPin={placingPin}
              onPlacePin={openNewPin}
              onEditPin={openExistingPin}
              onRemovePin={removePin}
              onRoutePick={
                mode === "explore" && !selectedRoute ? pickRoute : undefined
              }
              onReady={markMapReady}
              onUnavailable={() => setMapAvailable(false)}
            />
            <div className="map-footer">
              <ul className="map-legend" aria-label="Map legend">
                {activeRide || selectedRoute
                  ? drawing.lines.map((line) => (
                      <li key={line.id}>
                        <span
                          className={
                            line.dashed ? "map-swatch dashed" : "map-swatch"
                          }
                          style={{ color: line.color }}
                        />
                        {activeRide
                          ? routeLabel(line.route)
                          : "Toward " + line.direction}
                      </li>
                    ))
                  : routes.map((route) => (
                      <li key={route.id}>
                        <span
                          className="map-swatch"
                          style={{ color: routeColor(route) }}
                        />
                        {routeLabel(route)}
                      </li>
                    ))}
              </ul>
              {activeRide && (
                <ol className="map-pin-list">
                  {drawing.markers
                    .filter(({ number }) => number)
                    .map(({ stop, title, number }) => (
                      <li key={stop}>
                        <a
                          href={landmarkMap(stop)}
                          target="_blank"
                          rel="noopener"
                        >
                          {number}. {title} {nameOf(stop)} <ExternalLink />
                        </a>
                      </li>
                    ))}
                </ol>
              )}
              <div
                className="landmark-pin-guide"
                role="group"
                aria-label="Landmark pin guide"
              >
                <span className="landmark-pin-guide-item">
                  <MapPin aria-hidden="true" /> Landmarks
                </span>
                <span className="landmark-pin-guide-item from">
                  <MapPin aria-hidden="true" /> From
                </span>
                <span className="landmark-pin-guide-item to">
                  <MapPin aria-hidden="true" /> To
                </span>
                <p>
                  Click a landmark pin to view its name, area, and photo. Use
                  the selectors above to plan a ride.
                </p>
              </div>
              <p>
                Paths are approximate. Confirm the signboard and loading area
                with the driver.
              </p>
              {mapAvailable && basemap === "osm-3d" && (
                <p>Zoom in to see 3D buildings where mapped.</p>
              )}
              {mapAvailable && basemap === "carto" && (
                <p className="basemap-credit">
                  <a
                    href="https://github.com/openmaptiles/positron-gl-style#license"
                    target="_blank"
                    rel="noopener"
                  >
                    CARTO Positron design, adapted by OpenMapTiles
                  </a>
                </p>
              )}
            </div>
            <Dialog
              open={Boolean(pinDraft)}
              onOpenChange={(open) => {
                if (!open) closePinEditor();
              }}
            >
              {pinDraft && (
                <DialogContent className="personal-pin-dialog">
                  <form className="personal-pin-form" onSubmit={savePin}>
                    <DialogTitle>
                      {pinDraft.id ? "Edit map pin" : "Add a map pin"}
                    </DialogTitle>
                    <DialogDescription>
                      Choose an icon and add a note of up to {maxPinTextLength}{" "}
                      characters.
                    </DialogDescription>
                    <div
                      className="pin-type-picker"
                      role="group"
                      aria-label="Pin icon"
                    >
                      {userPinTypes.map(({ id, label }) => {
                        const Icon = userPinIcons[id];
                        return (
                          <Button
                            key={id}
                            type="button"
                            size="sm"
                            variant={pinType === id ? "secondary" : "outline"}
                            aria-pressed={pinType === id}
                            onClick={() => setPinType(id)}
                          >
                            <Icon /> {label}
                          </Button>
                        );
                      })}
                    </div>
                    <div>
                      <label
                        className="field-label"
                        htmlFor="personal-pin-note"
                      >
                        Note
                      </label>
                      <Input
                        id="personal-pin-note"
                        value={pinText}
                        maxLength={maxPinTextLength}
                        aria-describedby="personal-pin-count"
                        aria-invalid={Boolean(pinFormError)}
                        placeholder="Add a short place note"
                        onChange={(event) => {
                          setPinText(event.target.value);
                          setPinFormError("");
                        }}
                      />
                      <p
                        className="pin-character-count"
                        id="personal-pin-count"
                      >
                        {pinText.length} / {maxPinTextLength} characters
                      </p>
                    </div>
                    {pinFormError && (
                      <p className="form-error" role="alert">
                        {pinFormError}
                      </p>
                    )}
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={closePinEditor}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={!pinText.trim()}>
                        {pinDraft.id ? "Save changes" : "Save pin"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              )}
            </Dialog>
          </Card>
        </div>
        <JeepneyDirectory
          onPlan={plan}
          onMapRoute={(route) => {
            pickRoute(route);
            document
              .getElementById("routes")
              ?.scrollIntoView({ block: "start" });
          }}
        />

        <section
          className="info-section guide"
          id="guide"
          aria-labelledby="guide-title"
        >
          <div className="panel-title">
            <span className="panel-icon">
              <BookOpen />
            </span>
            <div>
              <h2 id="guide-title">First time riding?</h2>
              <p>A few local tips for getting around Iloilo.</p>
            </div>
          </div>
          <div className="guide-grid">
            {guide.map(([title, copy], index) => {
              const Icon = [BusFront, LocateFixed, MapPin][index];
              return (
                <article key={title}>
                  <Icon />
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap footer-inner">
          <a className="brand" href="#top">
            <span className="brand-icon">
              <BusFront />
            </span>
            Sakay <b>Iloilo</b>
          </a>
          <p>
            A commute guide for selected landmarks in and around Iloilo City.
          </p>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
