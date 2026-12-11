"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Plus,
  Trash2,
  Upload,
  ChevronUp,
  ChevronDown,
  Loader2,
  BookOpen,
  Check,
  Layers,
} from "lucide-react";
import { InteriorOption, Product } from "@/types";
import { convertToWebP, fileToDataUrl } from "@/lib/image-optimizer";

interface InteriorOptionsEditorProps {
  options: InteriorOption[];
  onChange: (next: InteriorOption[]) => void;
  availableProducts: Product[];
  productImages: string[];
}

function makeOptionId(label: string): string {
  const slug = label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || `interior-${Date.now()}`;
}

export default function InteriorOptionsEditor({
  options,
  onChange,
  availableProducts,
  productImages,
}: InteriorOptionsEditorProps) {
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const agendaProducts = availableProducts.filter(
    (p) => p.category === "agendas"
  );

  const handleAddManual = () => {
    const newOpt: InteriorOption = {
      id: `interior-${Date.now()}`,
      label: "",
      image: productImages[0] || "",
      inStock: true,
    };
    onChange([...options, newOpt]);
  };

  const handleToggleImportAgenda = (agenda: Product) => {
    const alreadyExists = options.some(
      (o) =>
        o.id === agenda.slug ||
        o.label.trim().toLowerCase() === agenda.name.trim().toLowerCase()
    );

    if (alreadyExists) {
      onChange(
        options.filter(
          (o) =>
            o.id !== agenda.slug &&
            o.label.trim().toLowerCase() !== agenda.name.trim().toLowerCase()
        )
      );
      return;
    }

    const img =
      agenda.images && agenda.images.length > 0 && agenda.images[0]
        ? agenda.images[0]
        : "";
    onChange([
      ...options,
      {
        id: agenda.slug || makeOptionId(agenda.name),
        label: agenda.name,
        image: img,
        inStock: agenda.inStock !== false,
      },
    ]);
  };

  const handleUpdate = (
    index: number,
    patch: Partial<InteriorOption>
  ) => {
    const next = options.map((opt, i) => (i === index ? { ...opt, ...patch } : opt));
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(options.filter((_, i) => i !== index));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= options.length) return;
    const next = [...options];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const handleUploadOptionImage = async (index: number, file: File) => {
    const opt = options[index];
    if (!opt || !file.type.startsWith("image/")) return;

    setUploadingId(opt.id);
    try {
      const webpFile = await convertToWebP(file, 800, 800, 0.82);
      let finalUrl = "";

      try {
        const res = await fetch(
          `/api/upload?filename=${encodeURIComponent(webpFile.name)}`,
          {
            method: "POST",
            body: webpFile,
          }
        );
        if (res.ok) {
          const data = await res.json();
          if (data.url) finalUrl = data.url;
        }
      } catch {
        // Fallback a DataURL si falla la subida
      }

      if (!finalUrl) {
        finalUrl = await fileToDataUrl(webpFile);
      }

      handleUpdate(index, { image: finalUrl });
    } catch (err) {
      console.error("Error subiendo imagen de interior", err);
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-3 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-950">
            Opciones de diseño interior ({options.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {agendaProducts.length > 0 && (
            <button
              type="button"
              onClick={() => setShowImportPanel((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-100 transition flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {showImportPanel
                  ? "Ocultar agendas"
                  : "Importar desde mis agendas"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleAddManual}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar manual</span>
          </button>
        </div>
      </div>

      {/* Panel rápido para importar agendas existentes */}
      {showImportPanel && agendaProducts.length > 0 && (
        <div className="p-3 bg-white rounded-xl border border-indigo-200 space-y-2">
          <p className="text-[11px] font-bold text-slate-600">
            Tildá las agendas cuyos interiores quieras ofrecer en este kit (copia nombre y foto automáticamente):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
            {agendaProducts.map((agenda) => {
              const isAdded = options.some(
                (o) =>
                  o.id === agenda.slug ||
                  o.label.trim().toLowerCase() === agenda.name.trim().toLowerCase()
              );
              const thumb =
                agenda.images && agenda.images[0]
                  ? agenda.images[0]
                  : "/agenda_fondo_kamaluso.jpg";

              return (
                <button
                  key={agenda.id}
                  type="button"
                  onClick={() => handleToggleImportAgenda(agenda)}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-left transition cursor-pointer ${
                    isAdded
                      ? "bg-indigo-50 border-indigo-400"
                      : "bg-slate-50 border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="relative w-8 h-8 rounded bg-white border border-slate-200 overflow-hidden flex-shrink-0">
                    <Image
                      src={thumb}
                      alt={agenda.name}
                      fill
                      className="object-contain p-0.5"
                      unoptimized
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-bold text-slate-800 truncate">
                      {agenda.name}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      ${agenda.price} UYU
                    </p>
                  </div>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 ${
                      isAdded
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "bg-white border-slate-300 text-transparent"
                    }`}
                  >
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Lista editable de opciones configuradas */}
      {options.length === 0 ? (
        <p className="text-xs text-indigo-800/80 bg-white/70 rounded-xl p-3 border border-dashed border-indigo-300 text-center">
          Todavía no agregaste diseños interiores. Usá <strong>Importar desde mis agendas</strong> o <strong>Agregar manual</strong>.
        </p>
      ) : (
        <div className="space-y-2">
          {options.map((opt, idx) => {
            const isUploading = uploadingId === opt.id;
            return (
              <div
                key={opt.id}
                className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-2.5 bg-white rounded-xl border border-indigo-100 shadow-2xs"
              >
                {/* Miniatura + Subir foto */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="relative w-12 h-12 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex-shrink-0">
                    {isUploading ? (
                      <div className="w-full h-full flex items-center justify-center">
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                      </div>
                    ) : (
                      <Image
                        src={opt.image || "/agenda_fondo_kamaluso.jpg"}
                        alt={opt.label || "Interior"}
                        fill
                        className="object-contain p-0.5"
                        unoptimized
                      />
                    )}
                  </div>

                  <label className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 transition">
                    <Upload className="w-3 h-3" />
                    <span>Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadOptionImage(idx, file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {/* Nombre del interior */}
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => handleUpdate(idx, { label: e.target.value })}
                    placeholder="Ej. Semanal Vertical Flor"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Controles: Stock + Orden + Eliminar */}
                <div className="flex items-center justify-between sm:justify-end gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdate(idx, { inStock: opt.inStock === false ? true : false })
                    }
                    className={`px-2 py-1 rounded-lg text-[10px] font-extrabold uppercase transition cursor-pointer ${
                      opt.inStock !== false
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-500 border border-slate-200"
                    }`}
                    title="Alternar disponibilidad de este diseño interior"
                  >
                    {opt.inStock !== false ? "En stock" : "Pausado"}
                  </button>

                  <div className="flex items-center">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      title="Subir"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === options.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      title="Bajar"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition cursor-pointer"
                    title="Eliminar opción"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-slate-500 leading-tight">
        Al activar esto, el cliente deberá elegir uno de estos diseños interiores antes de agregar el kit al carrito y verá la foto correspondiente al seleccionarlo.
      </p>
    </div>
  );
}
