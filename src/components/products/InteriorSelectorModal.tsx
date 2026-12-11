"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  ShoppingBag,
  Maximize2,
  ExternalLink,
  Check,
  Minus,
  Plus,
  Layers,
} from "lucide-react";
import {
  Product,
  InteriorOption,
  INTERIOR_OPTION_KEY,
} from "@/types";
import { useCart } from "@/components/cart/CartContext";
import { InteriorOptionsPicker } from "./InteriorOptionsPicker";

interface InteriorSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
}

export function InteriorSelectorModal({
  isOpen,
  onClose,
  product,
}: InteriorSelectorModalProps) {
  const { addToCart } = useCart();
  const [selectedOption, setSelectedOption] = useState<InteriorOption | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [showError, setShowError] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Reiniciar selección cada vez que se abre el modal (arranca sin nada seleccionado)
  useEffect(() => {
    if (isOpen) {
      setSelectedOption(null);
      setQuantity(1);
      setShowError(false);
      setIsZoomOpen(false);
      setAddedFeedback(false);
    }
  }, [isOpen, product.id]);

  // Escape y bloqueo de scroll del body
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isZoomOpen) {
          setIsZoomOpen(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isZoomOpen, onClose]);

  if (!isOpen) return null;

  const options = product.interiorOptions || [];
  const defaultProductImage =
    product.images && product.images.length > 0 && product.images[0]
      ? product.images[0]
      : "/agenda_fondo_kamaluso.jpg";
  const previewImage = selectedOption?.image || defaultProductImage;
  const previewCaption = selectedOption
    ? `Interior seleccionado: ${selectedOption.label}`
    : "Vista general del kit • Elegí un diseño para ver su interior";

  const handleConfirmAdd = () => {
    if (!selectedOption) {
      setShowError(true);
      return;
    }

    addToCart(
      product,
      quantity,
      true,
      { [INTERIOR_OPTION_KEY]: selectedOption.label },
      selectedOption.image || defaultProductImage
    );

    setAddedFeedback(true);
    setTimeout(() => {
      setAddedFeedback(false);
      onClose();
    }, 280);
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Elegir diseño interior para ${product.name}`}
    >
      <div
        className="bg-white w-full sm:max-w-3xl sm:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-brand-600 rounded-xl flex-shrink-0">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm sm:text-base leading-tight truncate">
                {product.name}
              </h2>
              <p className="text-[11px] text-slate-300">
                Elegí el diseño interior de tu kit
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Cerrar selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 flex-1">
          {/* Columna Imagen Preview */}
          <div className="md:col-span-5 flex flex-col gap-2.5">
            <div
              className="relative aspect-square w-full bg-gradient-to-b from-slate-50 to-slate-100 rounded-2xl border border-slate-200 overflow-hidden flex items-center justify-center p-3 group cursor-zoom-in"
              onClick={() => setIsZoomOpen(true)}
            >
              {selectedOption ? (
                <span className="absolute top-3 left-3 z-10 bg-emerald-600 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-sm max-w-[80%] truncate">
                  {selectedOption.label}
                </span>
              ) : (
                <span className="absolute top-3 left-3 z-10 bg-slate-900/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                  Vista del kit
                </span>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsZoomOpen(true);
                }}
                className="absolute bottom-3 right-3 z-10 p-2 rounded-xl bg-white/95 hover:bg-white text-slate-700 hover:text-brand-600 shadow-md border border-slate-200/80 transition-all cursor-pointer"
                title="Ampliar imagen"
                aria-label="Ampliar imagen del interior"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              <div className="relative w-full h-full">
                <Image
                  key={previewImage}
                  src={previewImage}
                  alt={selectedOption ? `${product.name} - ${selectedOption.label}` : product.name}
                  fill
                  className="object-contain transition-opacity duration-200"
                  sizes="(max-width: 768px) 90vw, 320px"
                  unoptimized
                />
              </div>
            </div>

            <p className="text-[11px] font-medium text-slate-500 text-center leading-snug">
              {previewCaption}
            </p>
          </div>

          {/* Columna Selector y Compra */}
          <div className="md:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              {/* Precio */}
              <div className="flex items-baseline justify-between bg-slate-50 px-4 py-3 rounded-2xl border border-slate-100">
                <span className="text-xs font-bold uppercase text-slate-600">
                  Precio por kit:
                </span>
                <div className="flex items-baseline gap-1.5">
                  {product.comparativePrice ? (
                    <span className="text-xs text-slate-400 line-through font-semibold">
                      ${product.comparativePrice.toLocaleString("es-UY")}
                    </span>
                  ) : null}
                  <span className="text-2xl font-black text-slate-900">
                    ${product.price.toLocaleString("es-UY")}
                  </span>
                  <span className="text-xs font-bold text-slate-500">UYU</span>
                </div>
              </div>

              {/* Opciones de interior */}
              <InteriorOptionsPicker
                options={options}
                selectedOptionId={selectedOption?.id || null}
                onSelect={(opt) => {
                  setSelectedOption(opt);
                  setShowError(false);
                }}
                showValidationError={showError}
                compact
              />
            </div>

            {/* Cantidad + Botón Agregar */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-extrabold uppercase text-slate-700 tracking-wider">
                  Cantidad de kits:
                </span>
                <div className="flex items-center border border-slate-300 rounded-xl bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-2 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label="Restar un kit"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10) || 1;
                      setQuantity(Math.max(1, val));
                    }}
                    className="w-12 text-center font-extrabold text-sm text-slate-900 focus:outline-none bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3 py-2 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label="Sumar un kit"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmAdd}
                className={`w-full py-3.5 px-5 rounded-2xl font-extrabold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  addedFeedback
                    ? "bg-emerald-600 text-white shadow-emerald-600/25"
                    : selectedOption
                    ? "bg-brand-600 hover:bg-brand-700 text-white shadow-brand-600/25 active:scale-98"
                    : "bg-slate-800 hover:bg-slate-900 text-white/95"
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>¡Agregado al Carrito!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>
                      {selectedOption
                        ? `Agregar al Carrito • $${(product.price * quantity).toLocaleString("es-UY")} UYU`
                        : "Elegí un diseño interior para agregar"}
                    </span>
                  </>
                )}
              </button>

              <div className="text-center">
                <Link
                  href={`/p/${product.slug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors"
                >
                  <span>Ver ficha técnica completa del kit</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Zoom Pantalla Completa */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={(e) => {
            e.stopPropagation();
            setIsZoomOpen(false);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsZoomOpen(false);
            }}
            className="fixed top-4 right-4 z-[95] p-3 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            aria-label="Cerrar zoom"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            className="relative w-full max-w-2xl aspect-square bg-white rounded-3xl overflow-hidden shadow-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={previewImage}
              alt={selectedOption ? selectedOption.label : product.name}
              fill
              className="object-contain p-2"
              sizes="90vw"
              unoptimized
            />
            {selectedOption && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/85 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg whitespace-nowrap">
                {selectedOption.label}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
