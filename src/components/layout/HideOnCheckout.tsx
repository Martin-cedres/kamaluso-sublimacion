"use client";

import React from "react";
import { usePathname } from "next/navigation";

export function HideOnCheckout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/checkout")) {
    return null;
  }
  return <>{children}</>;
}
