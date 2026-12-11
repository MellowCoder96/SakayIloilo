"use client";

import { ArrowRight, BusFront, ExternalLink, MapPin, Navigation, Search } from "lucide-react";
import { useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  findJeepneys, iloiloRouteGuide, iloiloRoutePlan, jeepneyDirectory, jeepneyNumber, jeepneySource, routeAliasGuide, type JeepneyEntry,
} from "@/lib/jeepney-directory";
import { nameOf, routes, stopsIn, type Route, type Stop } from "@/lib/transit";

const initialCount = 9;
const airportShuttle = routes.find((route) => route.id === "airport");

type DirectoryProps = {
  onMapRoute: (route: Route) => void;
  onPlan: (from: Stop, to: Stop, preferredRoute: Route["id"]) => void;
};

export function JeepneyDirectory({ onMapRoute, onPlan }: DirectoryProps) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<JeepneyEntry | null>(null);
  const searching = Boolean(query.trim());
  const matches = findJeepneys(query);
  const visible = searching || expanded ? matches : matches.slice(0, initialCount);
  const mappedRoute = detail ? routes.find((route) => route.id === detail.number) : undefined;

  return (
    <section className="info-section jeepney-directory" id="jeepneys" aria-labelledby="jeepney-title">
      <div className="section-top directory-heading">
        <div className="panel-title">
          <span className="panel-icon"><BusFront /></span>
          <div>
            <h2 id="jeepney-title">Iloilo jeepney directory</h2>
            <p>Find the route number, where it goes, and the landmarks it passes.</p>
          </div>
        </div>
        <div className="directory-search">
          <Search aria-hidden="true" />
          <Input type="search" id="jeepney-search" aria-label="Search jeepney routes"
            placeholder="Route number, landmark, or old name" value={query}
            onChange={(event) => setQuery(event.target.value)} />
        </div>
      </div>

      <div className="directory-count">
        <p aria-live="polite">
          {searching ? `${matches.length} ${matches.length === 1 ? "route matches" : "routes match"} your search`
            : `Showing ${visible.length} of ${jeepneyDirectory.length} jeepney routes`}
        </p>
        {searching && <Button type="button" size="sm" variant="ghost" onClick={() => setQuery("")}>Clear search</Button>}
      </div>

      <div className="route-grid" id="jeepney-list">
        {visible.map((entry) => (
          <Card key={entry.number} className="route-card directory-route">
            <button type="button" onClick={() => setDetail(entry)}>
              <span className="route-card-top">
                <Badge variant="secondary">Route {jeepneyNumber(entry.number)}</Badge>
                <ArrowRight aria-hidden="true" />
              </span>
              <strong>{entry.name}</strong>
              <span className="route-image">
                <Image
                  src={entry.image}
                  alt={entry.imageAlt}
                  fill
                  sizes="(max-width: 670px) 100vw, (max-width: 850px) 50vw, 33vw"
                  unoptimized
                />
              </span>
              <span className="route-landmark-label">Key landmarks</span>
              <span className="route-card-bottom">{entry.landmarks.join(" · ")}</span>
            </button>
          </Card>
        ))}
      </div>
      {!visible.length && <p className="directory-empty">No matching jeepney routes. Try a route number or a nearby landmark.</p>}

      <div className="directory-footer">
        {!searching && (
          <Button type="button" variant="outline" aria-expanded={expanded} aria-controls="jeepney-list"
            onClick={() => setExpanded(!expanded)}>
            {expanded ? "Show fewer routes" : "Show all 25 jeepney routes"}
          </Button>
        )}
        {airportShuttle && (
          <Button type="button" variant="ghost" onClick={() => {
            const stops = stopsIn(airportShuttle.trips[0][1]);
            onPlan(stops[0], stops.at(-1)!, airportShuttle.id);
          }}>
            Plan airport shuttle <ArrowRight />
          </Button>
        )}
      </div>
      <p className="directory-note">
        The directory follows the 25 routes approved under LTFRB Circular 2023-036 and uses the Ilonggo Engineer guide updated April 17, 2025.
        Confirm your direction and loading area with the driver before boarding.
      </p>
      <div className="source-row">
        <a href={iloiloRoutePlan} target="_blank" rel="noopener">LTFRB route plan <ExternalLink /></a>
        <a href={iloiloRouteGuide} target="_blank" rel="noopener">Ilonggo Engineer route guide <ExternalLink /></a>
        <a href={routeAliasGuide} target="_blank" rel="noopener">Older route names <ExternalLink /></a>
      </div>

      <Dialog open={Boolean(detail)} onOpenChange={(open) => { if (!open) setDetail(null); }}>
        {detail && <DialogContent className="route-dialog jeepney-dialog">
          <Badge variant="secondary"><BusFront /> Route {jeepneyNumber(detail.number)} · Jeepney</Badge>
          <DialogTitle>{detail.name}</DialogTitle>
          <DialogDescription>Look for route {jeepneyNumber(detail.number)} on the signboard and check the direction with the driver.</DialogDescription>

          {detail.olderNames && <section>
            <h3>Older route names</h3>
            <div className="dialog-stops">
              {detail.olderNames.map((name) => <Badge variant="outline" key={name}>{name}</Badge>)}
            </div>
          </section>}

          <section>
            <h3>Key landmarks along this route</h3>
            <ul className="directory-landmarks">
              {detail.landmarks.map((landmark) => (
                <li key={landmark}><MapPin aria-hidden="true" />{landmark}</li>
              ))}
            </ul>
          </section>

          {mappedRoute && <section className="directory-directions">
            <h3>Directions in the trip planner</h3>
            {mappedRoute.trips.map(([heading, path]) => {
              const stops = stopsIn(path);
              return (
                <div key={heading} className="directory-direction">
                  <h4>Toward {heading}</h4>
                  <p>{stops.map(nameOf).join(" → ")}</p>
                  <Button type="button" size="sm" variant="outline" onClick={() => {
                    setDetail(null);
                    onPlan(stops[0], stops.at(-1)!, mappedRoute.id);
                  }}>Plan this direction <ArrowRight /></Button>
                </div>
              );
            })}
          </section>}

          <div className="source-row">
            {mappedRoute && <Button type="button" onClick={() => {
              setDetail(null);
              onMapRoute(mappedRoute);
            }}><Navigation /> View on map</Button>}
            <a target="_blank" rel="noopener" href={jeepneySource(detail.number)}>
              {detail.number === 25 ? "Read the LTFRB route plan" : "View the full route guide"} <ExternalLink />
            </a>
          </div>
        </DialogContent>}
      </Dialog>
    </section>
  );
}
