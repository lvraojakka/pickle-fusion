"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type HomeHeroCarouselProps = {
  images: string[];
};

export default function HomeHeroCarousel({ images }: HomeHeroCarouselProps) {
  const validImages = images.filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (validImages.length <= 1) return;

    const interval = setInterval(() => {
      setActiveIndex((current) => (current + 1) % validImages.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [validImages.length]);

  if (validImages.length === 0) {
    return <div className="hero-photo" aria-hidden="true" />;
  }

  return (
    <div className="hero-photo hero-photo-carousel">
      <Image
        key={validImages[activeIndex]}
        className="hero-carousel-image"
        src={validImages[activeIndex]}
        alt="Pickle Fusion product"
        width={1200}
        height={800}
        sizes="100vw"
        priority
      />

      {validImages.length > 1 && (
        <div className="hero-carousel-dots">
          {validImages.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={`hero-carousel-dot ${
                index === activeIndex ? "active" : ""
              }`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show image ${index + 1}`}
              aria-current={index === activeIndex ? "true" : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
