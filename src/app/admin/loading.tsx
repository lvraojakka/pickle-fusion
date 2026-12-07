
"use client";

import { useEffect, useState } from "react";


export default function AdminLoading() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const updateTheme = () => {
      setIsDark(
        document.documentElement.getAttribute("data-theme") === "dark"
      );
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
      className={`pf-admin-loader ${isDark ? "dark" : "light"}`}
      role="status"
      aria-label="Preparing Pickle Fusion admin dashboard"
    >
      <div className="pf-admin-loader-content">

        {/* ORIGINAL PICKLE FUSION WORDMARK */}

        <div className="pf-admin-wordmark">
          PICKLE <i>FUSION</i>
          <small>Where Spice Meets Bite</small>
        </div>

        {/* GOLD DIVIDER */}

        <div className="pf-admin-divider" />

        {/* ADMIN LABEL */}

        <span className="pf-admin-label">
          ADMIN PANEL
        </span>

        {/* MAIN MESSAGE */}

        <h2 className="pf-admin-heading">
          Welcome back.
        </h2>

        {/* SUBTITLE */}

        <p className="pf-admin-subtitle">
          Setting up your workspace...
        </p>

        {/* PROGRESS SECTION */}

        <div className="pf-admin-progress-section">

          <div className="pf-admin-progress-info">
            <span>INITIALIZING DASHBOARD</span>
            <span className="pf-admin-status">LOADING</span>
          </div>

          <div
            className="pf-admin-progress-track"
            role="progressbar"
            aria-label="Dashboard initialization"
          >
            <div className="pf-admin-progress-bar" />
          </div>

        </div>

        <span className="pf-admin-footer">
          PICKLE FUSION <span>·</span> ADMINISTRATION
        </span>

      </div>
    </main>
  );
}
