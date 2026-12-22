"use client";

import { useEffect, useState } from "react";

export default function TypewriterText({ text }: { text: string }) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let index = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const animate = () => {
      if (!deleting) {
        index++;
        setDisplayedText(text.slice(0, index));

        if (index >= text.length) {
          deleting = true;
          timer = setTimeout(animate, 1800);
          return;
        }
      } else {
        index--;
        setDisplayedText(text.slice(0, index));

        if (index <= 0) {
          deleting = false;
          timer = setTimeout(animate, 500);
          return;
        }
      }

      timer = setTimeout(animate, deleting ? 30 : 55);
    };

    timer = setTimeout(animate, 300);

    return () => clearTimeout(timer);
  }, [text]);

  return (
    <span className="typewriter-text">
      {displayedText}
      <span className="typing-cursor">|</span>
    </span>
  );
}