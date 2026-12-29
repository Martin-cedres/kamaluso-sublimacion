"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Truck, Sparkles } from "lucide-react";
import { useShippingConfig } from "@/components/shipping/ShippingConfigContext";

export function ShippingPromoBar() {
  const pathname = usePathname();
  const { shippingConfig } = useShippingConfig();

  if (pathname?.startsWith("/admin") || !shippingConfig.showPromoBar) {
    return null;
  }

  const flat = shippingConfig.correoFlatPrice.toLocaleString("es-UY");
  const threshold = shippingConfig.correoFreeShippingThreshold.toLocaleString("es-UY");

  return (
    <div className="w-full bg-gradient-to-r from-slate-900 via-pink-950 to-slate-900 text-white border-b border-pink-500/30">
      <div className="max-w-7xl mx-auto px-3 py-1.5 flex items-center justify-center gap-2 text-center text-[11px] sm:text-xs font-bold leading-snug">
        <Truck className="w-3.5 h-3.5 text-pink-400 flex-shrink-0" />
        <span>
          <span className="text-pink-200">Correo Uruguayo</span> ${flat} precio único a todo el país
          {shippingConfig.correoFreeShippingEnabled && (
            <>
              <span className="mx-1.5 text-pink-500/70">•</span>
              <span className="inline-flex items-center gap-1 text-emerald-300 font-extrabold">
                <Sparkles className="w-3 h-3 flex-shrink-0" />
                <span>ENVÍO GRATIS desde ${threshold}</span>
              </span>
              <span className="hidden sm:inline text-slate-300 font-medium">
                {" "}(Domicilio y Agencia)
              </span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
