"use client";

import React from "react";
import { Info } from "lucide-react";
import { SiteNoticeConfig } from "@/types";

export interface DemandTopBarProps {
  notice: SiteNoticeConfig;
  onOpenDetails?: () => void;
  isPreview?: boolean;
}

export function DemandTopBar({
  notice,
  onOpenDetails,
  isPreview = false,
}: DemandTopBarProps) {
  return (
    <div
      id="kamaluso-demand-topbar"
      className="bg-gradient-to-r from-brand-700 via-brand-600 to-rose-500 text-white border-b border-white/15 overflow-x-hidden"
      data-nosnippet=""
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-1.5 sm:py-2 flex flex-wrap lg:flex-nowrap items-center justify-center sm:justify-between gap-1.5 sm:gap-3 text-xs">
        <div className="flex items-center justify-center sm:justify-start gap-2 min-w-0 text-center sm:text-left">
          <span className="hidden sm:inline-flex items-center rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white flex-shrink-0">
            {notice.badgeText || "Alta Demanda"}
          </span>

          {isPreview && (
            <span className="inline-flex items-center rounded-full bg-amber-300/20 border border-amber-200/40 px-2 py-0.5 text-[10px] font-bold text-amber-100 flex-shrink-0">
              Vista previa
            </span>
          )}

          <p className="font-semibold text-white/95 text-[11px] sm:text-xs leading-snug break-words">
            {notice.topBarText}
          </p>
        </div>

        {onOpenDetails && (
          <div className="flex items-center justify-center flex-shrink-0">
            <button
              type="button"
              onClick={onOpenDetails}
              className="bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold px-2.5 py-1 rounded-full text-[11px] inline-flex items-center gap-1 whitespace-nowrap transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Ver aviso</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
