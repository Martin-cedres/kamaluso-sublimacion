"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Product,
  InteriorOption,
  INTERIOR_OPTION_KEY,
  hasActiveInteriorOptions,
} from "@/types";
import { useCart } from "@/components/cart/CartContext";
import { useShippingConfig } from "@/components/shipping/ShippingConfigContext";
import { InteriorOptionsPicker } from "@/components/products/InteriorOptionsPicker";
import { ShoppingBag, Check, Sparkles, Gift, Truck, CalendarClock } from "lucide-react";

function getEstimatedDispatchLabel(businessDays = 2): string {
  const date = new Date();
  let added = 0;
  while (added < businessDays) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  return date.toLocaleDateString("es-UY", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

interface AddToCartDetailProps {
  product: Product;
  selectedInterior?: InteriorOption | null;
  onSelectInterior?: (option: InteriorOption) => void;
}

export function AddToCartDetail({
  product,
  selectedInterior: controlledInterior,
  onSelectInterior,
}: AddToCartDetailProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [internalInterior, setInternalInterior] = useState<InteriorOption | null>(null);
  const [showInteriorError, setShowInteriorError] = useState(false);
  const [estimatedDispatch, setEstimatedDispatch] = useState<string | null>(null);
  const { addToCart } = useCart();
  const { shippingConfig } = useShippingConfig();

  useEffect(() => {
    setEstimatedDispatch(getEstimatedDispatchLabel(2));
  }, []);

  const requiresInterior = hasActiveInteriorOptions(product);
  const activeInterior =
    controlledInterior !== undefined ? controlledInterior : internalInterior;

  const handleSelectInterior = (option: InteriorOption) => {
    setShowInteriorError(false);
    if (onSelectInterior) {
      onSelectInterior(option);
    } else {
      setInternalInterior(option);
    }
  };

  const handleAdd = () => {
    if (requiresInterior && !activeInterior) {
      setShowInteriorError(true);
      return;
    }

    if (requiresInterior && activeInterior) {
      const fallbackImg =
        product.images && product.images.length > 0 ? product.images[0] : undefined;
      addToCart(
        product,
        quantity,
        true,
        { [INTERIOR_OPTION_KEY]: activeInterior.label },
        activeInterior.image || fallbackImg
      );
    } else {
      addToCart(product, quantity, true);
    }

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const showPromoKit = Boolean(product.hasPromoKit) && product.slug !== "kit-x10";

  return (
    <div className="space-y-4 pt-2">
      {requiresInterior && product.interiorOptions && (
        <InteriorOptionsPicker
          options={product.interiorOptions}
          selectedOptionId={activeInterior?.id || null}
          onSelect={handleSelectInterior}
          showValidationError={showInteriorError}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
        <label className="text-xs font-extrabold uppercase text-slate-700 tracking-wider">
          {requiresInterior ? "Cantidad de Kits:" : "Cantidad de Unidades:"}
        </label>

        <div className="flex items-center border border-slate-300 rounded-xl bg-white shadow-sm overflow-hidden self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3.5 py-2 font-black text-slate-600 hover:bg-slate-100 transition-colors"
            title="Restar unidad"
          >
            -
          </button>

          <input
            type="number"
            min="1"
            max="999"
            value={quantity}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10) || 1;
              setQuantity(Math.max(1, val));
            }}
            className="w-14 text-center font-extrabold text-slate-900 text-sm focus:outline-none bg-transparent"
          />

          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="px-3.5 py-2 font-black text-slate-600 hover:bg-slate-100 transition-colors"
            title="Sumar unidad"
          >
            +
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className={`w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
          added
            ? "bg-emerald-600 text-white shadow-emerald-600/25"
            : requiresInterior && !activeInterior
            ? "bg-slate-800 hover:bg-slate-900 text-white shadow-slate-800/20"
            : "bg-brand-600 hover:bg-brand-700 text-white shadow-brand-600/25 active:scale-98"
        }`}
      >
        {added ? (
          <>
            <Check className="w-5 h-5" />
            <span>¡Agregado al Carrito ({quantity} u.)!</span>
          </>
        ) : (
          <>
            <ShoppingBag className="w-5 h-5" />
            <span>
              {requiresInterior && !activeInterior
                ? "Elegí un diseño interior para agregar"
                : `Agregar al Carrito • $${(product.price * quantity).toLocaleString("es-UY")} UYU`}
            </span>
          </>
        )}
      </button>

      {/* Ventana estimada de despacho y envío Correo Uruguayo */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 space-y-2 text-xs text-slate-700">
        <div className="flex items-start gap-2">
          <CalendarClock className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
          <p className="leading-snug">
            <span className="font-bold text-slate-900">Despacho estimado (48 hs hábiles):</span>{" "}
            {estimatedDispatch ? (
              <span>
                si confirmás el pago hoy, sale aprox. el{" "}
                <strong className="text-slate-900">{estimatedDispatch}</strong>.
              </span>
            ) : (
              <span>dentro de 2 días hábiles tras confirmar el pago.</span>
            )}
          </p>
        </div>
        <div className="flex items-start gap-2">
          <Truck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <p className="leading-snug">
            <strong className="text-slate-900">Correo Uruguayo:</strong> tarifa única{" "}
            <strong className="text-slate-900">
              $U {shippingConfig.correoFlatPrice.toLocaleString("es-UY")}
            </strong>{" "}
            (domicilio o agencia)
            {shippingConfig.correoFreeShippingEnabled && (
              <>
                {" "}·{" "}
                <strong className="text-emerald-700">
                  GRATIS desde $U{" "}
                  {shippingConfig.correoFreeShippingThreshold.toLocaleString("es-UY")}
                </strong>
              </>
            )}
            . También DAC, COTMI y retiro sin costo en San José.
          </p>
        </div>
      </div>

      {/* Banner de Incentivo Mayorista B2B (Cross-selling) */}
      {showPromoKit && (
        <div className="bg-gradient-to-r from-pink-50 via-purple-50 to-pink-50 p-4 rounded-2xl border border-pink-200/80 flex items-start gap-3 shadow-sm">
          <div className="p-2 bg-pink-600 text-white rounded-xl flex-shrink-0 mt-0.5">
            <Gift className="w-5 h-5" />
          </div>
          <div className="space-y-1 text-xs">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <span>Promo Mayorista: KIT x 10 (Con Descuento)</span>
              <Sparkles className="w-3.5 h-3.5 text-pink-600" />
            </h3>
            <p className="text-slate-600 leading-relaxed">
              ¿Llevás 10 o más unidades? Comprando el <strong>Kit x 10 obtenés precio especial con descuento</strong> por cantidad en tus insumos.
            </p>
            <Link
              href={
                product.promoKitSlug
                  ? (product.promoKitSlug.startsWith("/") ? product.promoKitSlug : `/p/${product.promoKitSlug}`)
                  : "/categoria/kits-promos"
              }
              className="inline-flex items-center gap-1 pt-1 font-bold text-pink-700 hover:text-pink-900 underline underline-offset-2"
            >
              <span>Ver Publicación del KIT x 10 con Descuento →</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
