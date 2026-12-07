"use client";

import { useEffect, useState } from "react";

export default function PickleLoading() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const updateTheme = () => {
      setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  return (
    <main
      className={`pf-loading-screen ${isDark ? "dark" : "light"}`}
      role="status"
      aria-label="Pickle Fusion loading"
    >
      <div className="pf-loading-content">
        <div className="pf-loading-wordmark">
          PICKLE <i>FUSION</i>
          <small>Where Spice Meets Bite</small>
        </div>

        <div className="pf-loading-divider" />

        <h2 className="pf-loading-heading">Preparing something delicious...</h2>

        <div className="pf-progress-track">
          <div className="pf-progress-bar" />
        </div>

        <p className="pf-loading-subtitle">
          A little patience, a lot of taste.
        </p>
      </div>
    </main>
  );
}
