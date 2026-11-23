
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

function getBackFallback(pathname: string) {
  // Checkout flow
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
    return "/cart";
  }

  // Cart
  if (pathname === "/cart" || pathname.startsWith("/cart/")) {
    return "/shop";
  }

  // Order success
  if (
    pathname === "/order-success" ||
    pathname.startsWith("/order-success/")
  ) {
    return "/orders";
  }

  // Individual order details
  if (/^\/orders\/[^/]+/.test(pathname)) {
    return "/orders";
  }

  // Orders list
  if (pathname === "/orders") {
    return "/account";
  }

  // Account and nested account pages
  if (pathname === "/account" || pathname.startsWith("/account/")) {
    return "/";
  }

  // Shop
  if (pathname === "/shop" || pathname.startsWith("/shop/")) {
    return "/";
  }

  // Contact and other inner pages
  return "/";
}

export default function StoreChrome({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isAdmin =
    pathname === "/admin" || pathname.startsWith("/admin/");

  const isHome = pathname === "/";
  const isInnerPage = !isAdmin && !isHome;

  const navigation = useRef({
    current: pathname,
    previous: null as string | null,
  });

  useEffect(() => {
    if (navigation.current.current !== pathname) {
      navigation.current.previous = navigation.current.current;
      navigation.current.current = pathname;
    }
  }, [pathname]);

  const handleBack = () => {
    const previous = navigation.current.previous;

    router.push(previous || getBackFallback(pathname));
  };

  return (
    <>
      {!isAdmin && header}

      {isInnerPage && (
        <div className="store-back-wrap">
          <button
            type="button"
            className="store-back-button"
            onClick={handleBack}
            aria-label="Go back to previous page"
          >
            <span aria-hidden="true">←</span>
            <span>Back</span>
          </button>
        </div>
      )}

      {children}

      {!isAdmin && footer}
    </>
  );
}
