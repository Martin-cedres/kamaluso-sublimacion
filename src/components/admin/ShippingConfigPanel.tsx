"use client";

import React, { useEffect, useState } from "react";
import { ShippingConfig } from "@/types";
import { DEFAULT_SHIPPING_CONFIG, sanitizeShippingConfig } from "@/lib/shipping-config";
import {
  Truck,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RotateCcw,
} from "lucide-react";

interface ShippingConfigPanelProps {
  onConfigChange?: (config: ShippingConfig) => void;
  onSavedToast?: (msg: string) => void;
}

export default function ShippingConfigPanel({
  onConfigChange,
  onSavedToast,
}: ShippingConfigPanelProps) {
  const [config, setConfig] = useState<ShippingConfig>(DEFAULT_SHIPPING_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    fetch("/api/shipping-config?fresh=1", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || typeof data !== "object") return;
        const clean = sanitizeShippingConfig(data as Partial<ShippingConfig>);
        setConfig(clean);
        onConfigChange?.(clean);
      })
      .catch(() => {
        if (active) setErrorMsg("No se pudo cargar la configuración de envíos.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/shipping-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Error al guardar la configuración.");
      }

      const saved = sanitizeShippingConfig(data.config as Partial<ShippingConfig>);
      setConfig(saved);
      onConfigChange?.(saved);
      const storageLabel =
        data.storage === "blob" ? "Vercel Blob (producción)" : "archivo local";
      const msg = `Configuración de envíos guardada en ${storageLabel}.`;
      setSuccessMsg(msg);
      onSavedToast?.(msg);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo guardar la configuración."
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-3 text-slate-500 text-sm font-semibold">
        <Loader2 className="w-5 h-5 animate-spin text-pink-600" />
        <span>Cargando configuración de envíos...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-pink-600" />
              <span>Configuración de Envíos — Correo Uruguayo</span>
            </h2>
            <p className="text-xs text-slate-500">
              Estos valores impactan en vivo en la cinta superior, el carrito, el checkout, el cálculo de Mercado Pago y los pedidos manuales.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfig({ ...DEFAULT_SHIPPING_CONFIG })}
            className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Valores sugeridos</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Precio único Correo Uruguayo */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="block text-xs font-extrabold text-slate-800">
              Precio único Correo Uruguayo (UYU)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-black text-sm">
                $
              </span>
              <input
                type="number"
                min={0}
                step={1}
                value={config.correoFlatPrice}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    correoFlatPrice: Math.max(0, Math.round(Number(e.target.value) || 0)),
                  }))
                }
                className="w-full pl-8 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-black text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Se aplica igual para <strong>Envío a Domicilio</strong> y{" "}
              <strong>Retiro en Agencia/Sucursal</strong> por Correo Uruguayo.
            </p>
          </div>

          {/* Precio COTMI Domicilio */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="block text-xs font-extrabold text-slate-800">
              Precio COTMI a Domicilio (UYU)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-black text-sm">
                $
              </span>
              <input
                type="number"
                min={0}
                step={1}
                value={config.cotmiHomePrice}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    cotmiHomePrice: Math.max(0, Math.round(Number(e.target.value) || 0)),
                  }))
                }
                className="w-full pl-8 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-black text-slate-900 focus:ring-2 focus:ring-pink-500 focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              COTMI retiro en agencia y DAC continúan con flete en destino ($0 en la web).
            </p>
          </div>

          {/* Envío Gratis Toggle + Umbral */}
          <div className="md:col-span-2 p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-black text-emerald-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>Envío GRATIS por Correo Uruguayo</span>
                </h3>
                <p className="text-[11px] text-emerald-800">
                  Bonifica el costo del Correo tanto en domicilio como en retiro en agencia cuando la compra alcanza el mínimo.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  checked={config.correoFreeShippingEnabled}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      correoFreeShippingEnabled: e.target.checked,
                    }))
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-emerald-400 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
              </label>
            </div>

            {config.correoFreeShippingEnabled && (
              <div className="max-w-xs space-y-1.5">
                <label className="block text-xs font-extrabold text-emerald-900">
                  Monto mínimo de compra (UYU)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700 font-black text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={config.correoFreeShippingThreshold}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        correoFreeShippingThreshold: Math.max(
                          0,
                          Math.round(Number(e.target.value) || 0)
                        ),
                      }))
                    }
                    className="w-full pl-8 pr-4 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm font-black text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Toggle cinta superior */}
          <div className="md:col-span-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-black text-slate-900">
                Mostrar cinta promocional superior en la web
              </h3>
              <p className="text-[11px] text-slate-500">
                Anuncia el precio único del Correo y el envío gratis arriba del menú en toda la tienda.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                checked={config.showPromoBar}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    showPromoBar: e.target.checked,
                  }))
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-pink-400 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600" />
            </label>
          </div>
        </div>

        {/* Vista previa en vivo */}
        <div className="space-y-2 pt-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            Vista previa de la cinta superior
          </span>
          {config.showPromoBar ? (
            <div className="w-full rounded-xl bg-gradient-to-r from-slate-900 via-pink-950 to-slate-900 text-white py-2 px-4 flex items-center justify-center gap-2 text-center text-xs font-bold shadow-sm">
              <Truck className="w-3.5 h-3.5 text-pink-400 flex-shrink-0" />
              <span>
                <span className="text-pink-200">Correo Uruguayo</span> $
                {config.correoFlatPrice.toLocaleString("es-UY")} precio único a todo el país
                {config.correoFreeShippingEnabled && (
                  <>
                    <span className="mx-1.5 text-pink-500/70">•</span>
                    <span className="text-emerald-300 font-extrabold">
                      ENVÍO GRATIS desde $
                      {config.correoFreeShippingThreshold.toLocaleString("es-UY")} (Domicilio y Agencia)
                    </span>
                  </>
                )}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-slate-100 border border-dashed border-slate-300 text-xs text-slate-500 text-center">
              Cinta superior oculta (las reglas del carrito y checkout siguen activas).
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Última actualización:{" "}
            {config.updatedAt
              ? new Date(config.updatedAt).toLocaleString("es-UY")
              : "—"}
          </span>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs sm:text-sm font-black rounded-xl shadow-md shadow-pink-600/20 flex items-center gap-2 transition disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Guardar Configuración de Envíos</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
