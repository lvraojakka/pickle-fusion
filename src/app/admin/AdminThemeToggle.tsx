"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export default function AdminThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

useEffect(() => {
  const current =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "dark"
      : "light";
  setTheme(current);
  setMounted(true);
}, []);

function toggleTheme() {
  const nextTheme: Theme = theme === "light" ? "dark" : "light";

  setTheme(nextTheme);
  document.documentElement.setAttribute("data-theme", nextTheme); // was data-admin-theme
  localStorage.setItem("admin-theme", nextTheme);
}

  return (
    <button
      type="button"
      className="admin-theme-icon-button"
      onClick={toggleTheme}
      disabled={!mounted}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      {theme === "light" ? "☾" : "☀"}
    </button>
  );
}