"use client";

/* =========================================
   WHATSAPP CONFIGURATION
========================================= */

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8885851441";

const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hi Pickle Fusion! I would like to know about international shipping.",
)}`;

/* =========================================
   CUSTOM WHATSAPP SVG ICON
========================================= */

function WhatsAppIcon({ size = 17 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16 .5A15.4 15.4 0 0 0 2.8 24L.5 31.5l7.7-2A15.5 15.5 0 1 0 16 .5Zm0 28a12.5 12.5 0 0 1-6.4-1.8l-.5-.3-4.6 1.2 1.2-4.5-.3-.5A12.5 12.5 0 1 1 16 28.5Zm6.9-9.3c-.4-.2-2.3-1.1-2.7-1.2-.4-.1-.6-.2-.9.2-.3.4-1 1.2-1.2 1.5-.2.2-.4.3-.8.1-.4-.2-1.7-.6-3.2-2-1.2-1-2-2.3-2.2-2.7-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.7.1-.2 0-.5 0-.7l-1.2-2.9c-.3-.7-.6-.6-.9-.6h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.3s1.4 3.8 1.6 4.1c.2.3 2.8 4.3 6.8 6 .9.4 1.6.6 2.1.7.9.3 1.8.2 2.4.1.8-.1 2.3-.9 2.6-1.8.3-.9.3-1.7.2-1.8-.1-.2-.4-.3-.8-.5Z" />
    </svg>
  );
}

/* =========================================
   SMALL BRANDED DELIVERY VAN (TEXT ONLY)
========================================= */

function DeliveryVan() {
  return (
    <div className="pf-van-wrapper" aria-hidden="true">
      {/* Golden Speed Trails */}
      <div className="pf-speed-trails">
        <span className="pf-trail pf-trail-1" />
        <span className="pf-trail pf-trail-2" />
        <span className="pf-trail pf-trail-3" />
      </div>

      {/* Compact Foreground Van (136px x 50px, text-only branding) */}
      <svg
        className="pf-van-svg"
        viewBox="0 0 136 50"
        width="136"
        height="50"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Ground Shadow */}
        <ellipse cx="68" cy="46.5" rx="58" ry="2.4" fill="rgba(15, 61, 36, 0.16)" />

        {/* Cargo Body */}
        <path
          d="M12 9C12 6.5 14 4.5 16.5 4.5H90C91.6569 4.5 93 5.84315 93 7.5V39H12V9Z"
          fill="#FFFDF9"
          stroke="#14532D"
          strokeWidth="1.5"
        />

        {/* Cab Front */}
        <path
          d="M93 14.5H109.5C112 14.5 114.3 15.8 115.5 18L121.2 28.5C122 30 122.4 31.6 122.4 33.3V39H93V14.5Z"
          fill="#F2F7F3"
          stroke="#14532D"
          strokeWidth="1.5"
        />

        {/* Windshield */}
        <path
          d="M97 17.8H108.4C109.6 17.8 110.7 18.5 111.3 19.6L115 26.8H97V17.8Z"
          fill="#D5E5D8"
          stroke="#14532D"
          strokeWidth="1.1"
        />

        {/* Headlight & Taillight */}
        <rect x="119.5" y="31.5" width="3.2" height="4.2" rx="1" fill="#EAB308" />
        <rect x="11" y="30.5" width="2.4" height="5" rx="0.8" fill="#B91C1C" />

        {/* Gold & Forest Trim Stripe */}
        <rect x="12.75" y="33" width="79.5" height="3.2" fill="#14532D" />
        <rect x="93.75" y="33" width="28" height="2" fill="#D99B16" />

        {/* Clean Brand Name Only (No Logo Icon) */}
        <text
          x="52.5"
          y="23.5"
          textAnchor="middle"
          fill="#14532D"
          fontSize="9.8"
          fontWeight="800"
          letterSpacing="0.025em"
          fontFamily="inherit"
        >
          Pickle Fusion
        </text>

        {/* Rear Wheel */}
        <g className="pf-wheel pf-wheel-rear">
          <circle cx="32" cy="40" r="6.8" fill="#132A1C" />
          <circle cx="32" cy="40" r="3.1" fill="#E8F0EA" />
          <line x1="32" y1="36.9" x2="32" y2="43.1" stroke="#132A1C" strokeWidth="1.1" />
          <line x1="28.9" y1="40" x2="35.1" y2="40" stroke="#132A1C" strokeWidth="1.1" />
        </g>

        {/* Front Wheel */}
        <g className="pf-wheel pf-wheel-front">
          <circle cx="103.5" cy="40" r="6.8" fill="#132A1C" />
          <circle cx="103.5" cy="40" r="3.1" fill="#E8F0EA" />
          <line x1="103.5" y1="36.9" x2="103.5" y2="43.1" stroke="#132A1C" strokeWidth="1.1" />
          <line x1="100.4" y1="40" x2="106.6" y2="40" stroke="#132A1C" strokeWidth="1.1" />
        </g>
      </svg>
    </div>
  );
}

/* =========================================
   DELIVERY TICKER COMPONENT
========================================= */

export default function DeliveryTicker() {
  return (
    <section
      className="pf-international-delivery"
      aria-label="International delivery information"
    >
      {/* Stationary Single-Row Content */}
      <div className="pf-delivery-content">
        <div className="pf-delivery-text-group">
          <span className="pf-delivery-title">We Deliver Worldwide</span>
          <span className="pf-delivery-divider" aria-hidden="true">
            |
          </span>
          <span className="pf-delivery-countries">USA · UK · EUROPE</span>
          <span className="pf-delivery-divider" aria-hidden="true">
            |
          </span>
          <span className="pf-delivery-charges">Courier Charges Apply *</span>
        </div>

        <a
          href={WHATSAPP_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="pf-delivery-whatsapp"
          aria-label="Ask Pickle Fusion on WhatsApp"
        >
          <WhatsAppIcon size={17} />
          <span>Ask on WhatsApp</span>
        </a>
      </div>

      {/* Moving Van Layer */}
      <div className="pf-van-track" aria-hidden="true">
        <DeliveryVan />
      </div>
    </section>
  );
}