
"use client";

import { useEffect, useState } from "react";

type AdminToastProps = {
  message?: string;
};

export default function AdminToast({ message }: AdminToastProps) {
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }

    setVisible(true);

    const timer = window.setTimeout(() => {
      setVisible(false);

      // Remove notice from URL after hiding the toast
      const url = new URL(window.location.href);
      url.searchParams.delete("notice");
      window.history.replaceState({}, "", url.toString());
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message || !visible) return null;

  const isError =
    /could not|cannot|invalid|failed|error/i.test(message);

  return (
    <div
      className={`admin-toast ${isError ? "error" : "success"}`}
      role="status"
    >
      <span className="admin-toast-icon">
        {isError ? "!" : "✓"}
      </span>

      <span>{message}</span>

      {/* Animated progress line */}
      <div className="admin-toast-progress" />
    </div>
  );
}
