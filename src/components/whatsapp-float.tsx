
"use client";

import { useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";


const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8885851441";


export default function WhatsAppFloat() {
  const buttonRef = useRef<HTMLAnchorElement>(null);

  const drag = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    offsetX: 0,
    offsetY: 0,
    startX: 0,
    startY: 0,
  });

  const message = encodeURIComponent(
    "Hi Pickle Fusion! I would like to know more about your pickles."
  );

  function handlePointerDown(e: ReactPointerEvent<HTMLAnchorElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const el = buttonRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();

    drag.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      startX: e.clientX,
      startY: e.clientY,
    };

    // Convert initial position to viewport coordinates.
    el.style.left = `${rect.left}px`;
    el.style.top = `${rect.top}px`;
    el.style.right = "auto";
    el.style.bottom = "auto";

    e.preventDefault();
  }

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  }

  return (
    <>
      <a
        ref={buttonRef}
        href={
          WHATSAPP_NUMBER
            ? `https://wa.me/${WHATSAPP_NUMBER.replace(/\D/g, "")}?text=${message}`
            : "#"
        }
        className="pf-whatsapp"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Pickle Fusion on WhatsApp"
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      >
        <span className="pf-whatsapp-label">
          Chat on WhatsApp
        </span>

        <span className="pf-whatsapp-button">
          <svg
            viewBox="0 0 32 32"
            width="34"
            height="34"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M16 .5A15.4 15.4 0 0 0 2.8 24L.5 31.5l7.7-2A15.5 15.5 0 1 0 16 .5Zm0 28a12.5 12.5 0 0 1-6.4-1.8l-.5-.3-4.6 1.2 1.2-4.5-.3-.5A12.5 12.5 0 1 1 16 28.5Zm6.9-9.3c-.4-.2-2.3-1.1-2.7-1.2-.4-.1-.6-.2-.9.2-.3.4-1 1.2-1.2 1.5-.2.2-.4.3-.8.1-.4-.2-1.7-.6-3.2-2-1.2-1-2-2.3-2.2-2.7-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.7.1-.2 0-.5 0-.7l-1.2-2.9c-.3-.7-.6-.6-.9-.6h-.8c-.3 0-.7.1-1.1.5-.4.4-1.4 1.4-1.4 3.3s1.4 3.8 1.6 4.1c.2.3 2.8 4.3 6.8 6 .9.4 1.6.6 2.1.7.9.3 1.8.2 2.4.1.8-.1 2.3-.9 2.6-1.8.3-.9.3-1.7.2-1.8-.1-.2-.4-.3-.8-.5Z" />
          </svg>
        </span>
      </a>

      {/* Native pointer tracking outside React rendering */}
      <DragController buttonRef={buttonRef} drag={drag} />
    </>
  );
}

function DragController({
  buttonRef,
  drag,
}: {
  buttonRef: React.RefObject<HTMLAnchorElement | null>;
  drag: React.MutableRefObject<{
    active: boolean;
    moved: boolean;
    pointerId: number;
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
  }>;
}) {
 

  useEffect(() => {
    function move(e: PointerEvent) {
      const d = drag.current;
      const el = buttonRef.current;

      if (!d.active || e.pointerId !== d.pointerId || !el) return;

      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;

      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        d.moved = true;
      }

      if (!d.moved) return;

      e.preventDefault();

      const rect = el.getBoundingClientRect();

      const x = Math.max(
        0,
        Math.min(window.innerWidth - rect.width, e.clientX - d.offsetX)
      );

      const y = Math.max(
        0,
        Math.min(window.innerHeight - rect.height, e.clientY - d.offsetY)
      );

      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }

    function stop(e: PointerEvent) {
      if (drag.current.pointerId !== e.pointerId) return;
      drag.current.active = false;
    }

    document.addEventListener("pointermove", move, { passive: false });
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);

    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
    };
  }, [buttonRef, drag]);

  return null;
}
