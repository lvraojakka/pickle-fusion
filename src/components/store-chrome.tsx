
"use client";

import { usePathname } from "next/navigation";
import { StoreHeader, StoreFooter } from "@/components/store";

export default function StoreChrome() {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminRoute) return null;

  return (
    <>
      <StoreHeader />
      <StoreFooter />
    </>
  );
}
