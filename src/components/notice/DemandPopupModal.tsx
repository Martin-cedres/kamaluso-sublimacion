"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { X, Clock, ArrowRight } from "lucide-react";
import { SiteNoticeConfig } from "@/types";

export interface DemandPopupModalProps {
  notice: SiteNoticeConfig;
  isOpen: boolean;
  onClose: () => void;
  onPrimaryAction?: () => void;
  isPreview?: boolean;
}

export function DemandPopupModal({
  notice,
  isOpen,
  onClose,
  onPrimaryAction,
  isPreview = false,
}: DemandPopupModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-kamaluso-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="demand-notice-title"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-[500px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col bg-white rounded-3xl sm:rounded-[28px] shadow-[0_24px_70px_-15px_rgba(15,23,42,0.45)] border border-rose-100/80 overflow-hidden animate-kamaluso-modal"
      >
        <div
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-brand-600 via-rose-500 to-amber-400"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar aviso"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-slate-500 hover:text-slate-900 border border-rose-100/80 shadow-sm flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="overflow-y-auto overscroll-contain flex-1 min-h-0">
          <div className="bg-gradient-to-br from-brand-50/90 via-rose-50/60 to-amber-50/50 px-5 sm:px-8 pt-5 sm:pt-6 pb-4 sm:pb-5 border-b border-rose-100/70">
            <div className="flex items-center gap-2.5 sm:gap-3 pr-10">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white shadow-md ring-1 ring-rose-100 flex items-center justify-center p-1.5 flex-shrink-0">
                <Image
                  src="/logo-header.png"
                  alt="Kamaluso"
                  width={36}
                  height={36}
                  className="object-contain w-full h-full"
                />
              </div>

              <span className="inline-flex items-center rounded-full bg-white/95 border border-rose-200/80 px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-brand-700 shadow-sm leading-tight">
                {notice.badgeText || "Alta Demanda"}
              </span>
            </div>

            <h2
              id="demand-notice-title"
              className="font-black text-lg sm:text-2xl text-slate-900 leading-snug tracking-tight mt-3 sm:mt-4"
            >
              {notice.title}
            </h2>
          </div>

          <div className="px-5 sm:px-8 py-4 sm:py-5 space-y-3.5 sm:space-y-4">
            <p className="text-[13px] sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">
              {notice.message}
            </p>

            {notice.highlightNote.trim().length > 0 && (
              <div className="bg-amber-50/85 border border-amber-200/80 rounded-2xl p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-3">
                <span
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-100 border border-amber-200/80 text-amber-700 flex items-center justify-center flex-shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
                <p className="text-xs sm:text-[13px] font-semibold text-amber-950 leading-relaxed">
                  {notice.highlightNote}
                </p>
              </div>
            )}
          </div>

          <div className="px-5 sm:px-8 pb-5 sm:pb-6 pt-1 space-y-2.5">
            <button
              type="button"
              onClick={onPrimaryAction || onClose}
              className="w-full bg-gradient-to-r from-brand-600 to-rose-500 hover:from-brand-700 hover:to-rose-600 active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm py-3 sm:py-3.5 px-4 sm:px-5 rounded-2xl shadow-lg shadow-brand-600/25 flex items-center justify-center gap-2 text-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              <span>{notice.primaryCtaText}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            {isPreview ? (
              <div className="pt-1 flex justify-center">
                <span className="inline-flex items-center rounded-full bg-amber-100/90 border border-amber-200 px-3 py-1 text-[11px] font-bold text-amber-900">
                  Modo Vista Previa — así lo verán tus clientes
                </span>
              </div>
            ) : (
              <p className="pt-1 text-center text-[11px] font-medium text-slate-400">
                Kamaluso · Fábrica de Papelería Sublimable · San José, Uruguay
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
