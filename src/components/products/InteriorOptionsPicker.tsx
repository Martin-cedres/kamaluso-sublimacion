"use client";

import React from "react";
import Image from "next/image";
import { Check, AlertCircle, Layers } from "lucide-react";
import { InteriorOption } from "@/types";

interface InteriorOptionsPickerProps {
  options: InteriorOption[];
  selectedOptionId: string | null;
  onSelect: (option: InteriorOption) => void;
  showValidationError?: boolean;
  compact?: boolean;
}

export function InteriorOptionsPicker({
  options,
  selectedOptionId,
  onSelect,
  showValidationError = false,
  compact = false,
}: InteriorOptionsPickerProps) {
  const validOptions = options.filter((opt) => Boolean(opt.label?.trim()));
  if (validOptions.length === 0) return null;

  const selectedOption = validOptions.find((o) => o.id === selectedOptionId) || null;

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${
        showValidationError && !selectedOption
          ? "border-rose-400 bg-rose-50/60 ring-2 ring-rose-200"
          : "border-slate-200 bg-slate-50/70"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-brand-600 flex-shrink-0" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            Diseño interior del kit *
          </span>
        </div>
        {selectedOption ? (
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full truncate max-w-[180px]">
            {selectedOption.label}
          </span>
        ) : (
          <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            Obligatorio
          </span>
        )}
      </div>

      {showValidationError && !selectedOption && (
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-white/90 border border-rose-200 rounded-xl px-3 py-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
          <span>Elegí un diseño interior para poder agregar este kit al carrito.</span>
        </div>
      )}

      <div
        className={`grid gap-2 ${
          compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2"
        }`}
      >
        {validOptions.map((option) => {
          const isSelected = option.id === selectedOptionId;
          const isAvailable = option.inStock !== false;
          const thumb = option.image || "/agenda_fondo_kamaluso.jpg";

          return (
            <button
              key={option.id}
              type="button"
              disabled={!isAvailable}
              onClick={() => isAvailable && onSelect(option)}
              className={`group relative flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${
                !isAvailable
                  ? "opacity-55 cursor-not-allowed bg-slate-100 border-slate-200"
                  : isSelected
                  ? "bg-white border-brand-600 ring-2 ring-brand-500/20 shadow-sm cursor-pointer"
                  : "bg-white border-slate-200 hover:border-brand-300 hover:shadow-xs cursor-pointer"
              }`}
              aria-pressed={isSelected}
            >
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-slate-50 border border-slate-100 flex-shrink-0">
                <Image
                  src={thumb}
                  alt={option.label}
                  fill
                  className="object-contain p-0.5"
                  unoptimized
                />
              </div>

              <div className="flex-1 min-w-0 pr-5">
                <p
                  className={`text-xs font-bold leading-snug line-clamp-2 ${
                    isSelected ? "text-brand-700" : "text-slate-800"
                  }`}
                >
                  {option.label}
                </p>
                {!isAvailable && (
                  <span className="inline-block mt-0.5 text-[10px] font-bold text-slate-500 uppercase">
                    Sin stock
                  </span>
                )}
              </div>

              <span
                className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                  isSelected
                    ? "bg-brand-600 border-brand-600 text-white"
                    : "bg-white border-slate-300 text-transparent group-hover:border-brand-400"
                }`}
              >
                <Check className="w-3 h-3" strokeWidth={3} />
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-[11px] text-slate-500 leading-relaxed">
        Todas las agendas de este kit llevarán el diseño interior elegido. Si querés combinar otro diseño, agregá otro kit por separado.
      </p>
    </div>
  );
}
