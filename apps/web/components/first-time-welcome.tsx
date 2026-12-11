"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BusFront, Map, MapPin, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommutePlanner } from "@/components/commute-planner";

export function FirstTimeWelcome() {
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [loading]);

  function startApp() {
    setLoading(true);
    setStarted(true);
  }

  const finishLoading = useCallback(() => setLoading(false), []);

  if (started) {
    return (
      <>
        <div aria-hidden={loading} inert={loading}>
          <CommutePlanner onReady={finishLoading} />
        </div>
        {loading && (
          <div className="welcome-loading" role="status" aria-live="polite">
            <section className="welcome-loading-card" aria-labelledby="welcome-loading-title">
              <span className="welcome-brand"><span className="welcome-brand-icon"><BusFront /></span>Sakay <b>Iloilo</b></span>
              <div className="welcome-loading-icon"><BusFront /></div>
              <p className="welcome-eyebrow"><MapPin /> YOUR ILOILO COMMUTE, SIMPLIFIED</p>
              <h1 id="welcome-loading-title">Getting your ride ready.</h1>
              <p className="welcome-loading-copy">Mapping out your next trip around Iloilo.</p>
              <div className="welcome-progress" role="progressbar" aria-label="Loading Sakay Iloilo">
                <span />
              </div>
              <p className="welcome-note">Just a moment...</p>
            </section>
          </div>
        )}
      </>
    );
  }

  return (
    <main className="welcome-screen">
      <section className="welcome-card" aria-labelledby="welcome-title">
        <span className="welcome-brand"><span className="welcome-brand-icon"><BusFront /></span>Sakay <b>Iloilo</b></span>
        <div className="welcome-content">
          <div className="welcome-copy">
            <span className="welcome-eyebrow"><MapPin /> YOUR ILOILO COMMUTE, SIMPLIFIED</span>
            <h1 id="welcome-title">Getting around Iloilo starts here.</h1>
            <p className="welcome-description">Sakay Iloilo helps you figure out which jeepney or shuttle to take, where to board, and when to get off.</p>
            <ul className="welcome-features">
              <li><span><Route /></span><div><strong>Plan your ride</strong><small>Pick two landmarks and find a route.</small></div></li>
              <li><span><Map /></span><div><strong>Explore the city</strong><small>See routes and stops on the map.</small></div></li>
              <li><span><MapPin /></span><div><strong>Ride with confidence</strong><small>Get simple boarding and drop-off tips.</small></div></li>
            </ul>
            <Button type="button" className="welcome-cta" onClick={startApp}>Let's get started <ArrowRight /></Button>
            <p className="welcome-note">A handy local guide for getting around Iloilo City.</p>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <div className="welcome-art-sun" />
            <div className="welcome-route-line"><i /><i /><i /></div>
            <div className="welcome-bus"><BusFront /></div>
            <span className="welcome-map-label">ILOILO CITY</span>
          </div>
        </div>
      </section>
    </main>
  );
}
