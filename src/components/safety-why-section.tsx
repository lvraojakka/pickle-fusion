
"use client";

import Link from "next/link";
import {
  Leaf,
  FlaskConical,
  CookingPot,
  ShieldCheck,
  Sprout,
  Heart,
} from "lucide-react";

export default function SafetyWhySection() {
  return (
    <section className="safety-why-section">

      {/* LEFT: FOOD SAFETY CARD */}
      <div className="safety-feature-card">

        {/* Custom scalloped gold border */}
        <svg
          className="safety-card-border"
          viewBox="0 0 460 540"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="
              M230 5
              C275 5 300 38 350 42
              C390 45 395 70 412 91
              C443 112 455 132 455 172
              L455 365
              C455 405 443 425 412 447
              C395 470 390 493 350 497
              C300 502 275 535 230 535
              C185 535 160 502 110 497
              C70 493 65 470 48 447
              C17 425 5 405 5 365
              L5 172
              C5 132 17 112 48 91
              C65 70 70 45 110 42
              C160 38 185 5 230 5
              Z
            "
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="safety-card-content">

          <p className="safety-eyebrow">
            MADE IN VIJAYAWADA
          </p>

          <h2>
            Food safety
            <br />
            matters to us.
          </h2>

          <p className="safety-description">
            View the registration details for Pickle Fusion.
          </p>

          <Link
            href="/food-safety"
            className="safety-registration-button"
          >
            Food safety &amp; registration
            <span aria-hidden="true">→</span>
          </Link>

        </div>

        {/* Bottom decorative leaf */}
        <div className="safety-card-decoration" aria-hidden="true">
          <Leaf />
          <Leaf />
        </div>

      </div>


      {/* RIGHT: WHY CHOOSE PICKLE FUSION */}
      <div className="why-choose-content">

        <h2 className="why-choose-heading">
          Why Choose <span>Pickle Fusion?</span>
        </h2>

        <p className="why-choose-description">
          Where traditional Andhra recipes meet fresh
          ingredients — our handcrafted pickles deliver
          authentic homestyle taste with zero preservatives.
        </p>


        {/* SIX TRUST BADGES */}
        <div className="why-trust-badges">

          <div className="why-trust-item">
            <Leaf aria-hidden="true" />
            <span>
              100%
              <br />
              Natural
            </span>
          </div>

          <div className="why-trust-item">
            <FlaskConical aria-hidden="true" />
            <span>
              No
              <br />
              Preservatives
            </span>
          </div>

          <div className="why-trust-item">
            <CookingPot aria-hidden="true" />
            <span>
              Traditional
              <br />
              Recipes
            </span>
          </div>

          <div className="why-trust-item">
            <ShieldCheck aria-hidden="true" />
            <span>
              FSSAI
              <br />
              Certified
            </span>
          </div>

          <div className="why-trust-item">
            <Sprout aria-hidden="true" />
            <span>
              Fresh
              <br />
              Ingredients
            </span>
          </div>

          <div className="why-trust-item">
            <Heart aria-hidden="true" />
            <span>
              Handcrafted
              <br />
              with Love
            </span>
          </div>

        </div>

      </div>

    </section>
  );
}
