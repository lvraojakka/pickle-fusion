"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

type Action = "create" | "update" | "delete";

const PENDING_TEXT: Record<Action, string> = {
  create: "Creating…",
  update: "Updating…",
  delete: "Deleting…",
};

export function SubmitButton({
  children,
  action = "update",
  pendingText,
  className,
}: {
  children: ReactNode;
  action?: Action;
  pendingText?: string; // optional override
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      aria-busy={pending}
      data-pending={pending || undefined}
    >
      {pending ? (pendingText ?? PENDING_TEXT[action]) : children}
    </button>
  );
}