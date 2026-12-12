"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ShoppingCart, ArrowRight } from "lucide-react";
import { useCart } from "./CartContext";

export function MobileCartBar() {
  const pathname = usePathname();
  const { totalItems, totalPrice, isCartOpen, setIsCartOpen } = useCart();

  if (
    totalItems <= 0 ||
    isCartOpen ||
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/admin")
  ) {
    return null;
  }

  return (
    <div
      className="fixed bottom-3 left-3 right-3 z-40 md:hidden font-sans"
      data-nosnippet
    >
      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white rounded-2xl px-4 py-3 shadow-2xl border border-slate-700/80 flex items-center justify-between gap-3 transition cursor-pointer"
        aria-label={`Ver carrito con ${totalItems} ${totalItems === 1 ? "artículo" : "artículos"}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative bg-pink-600 p-2 rounded-xl flex-shrink-0">
            <ShoppingCart className="w-4 h-4 text-white" />
            <span className="absolute -top-1.5 -right-1.5 bg-white text-pink-700 text-[10px] font-black min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow">
              {totalItems}
            </span>
          </div>
          <div className="text-left min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 leading-none">
              Tu Carrito ({totalItems} {totalItems === 1 ? "u." : "u."})
            </span>
            <span className="block text-sm font-black text-white leading-tight mt-0.5">
              ${totalPrice.toLocaleString("es-UY")}{" "}
              <span className="text-[10px] font-bold text-slate-400">UYU</span>
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 bg-pink-600 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl flex-shrink-0">
          <span>Ver carrito</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
}
