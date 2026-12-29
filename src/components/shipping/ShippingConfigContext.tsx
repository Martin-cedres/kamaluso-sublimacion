"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { ShippingConfig } from "@/types";
import { DEFAULT_SHIPPING_CONFIG, sanitizeShippingConfig } from "@/lib/shipping-config";

interface ShippingConfigContextValue {
  shippingConfig: ShippingConfig;
  setShippingConfig: (config: ShippingConfig) => void;
  refreshShippingConfig: () => Promise<void>;
}

const ShippingConfigContext = createContext<ShippingConfigContextValue>({
  shippingConfig: DEFAULT_SHIPPING_CONFIG,
  setShippingConfig: () => {},
  refreshShippingConfig: async () => {},
});

export function ShippingConfigProvider({
  initialConfig,
  children,
}: {
  initialConfig: ShippingConfig;
  children: React.ReactNode;
}) {
  const [shippingConfig, setShippingConfigState] = useState<ShippingConfig>(() =>
    sanitizeShippingConfig(initialConfig)
  );

  const setShippingConfig = useCallback((config: ShippingConfig) => {
    setShippingConfigState(sanitizeShippingConfig(config));
  }, []);

  const refreshShippingConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/shipping-config?fresh=1", {
        cache: "no-store",
      });
      if (res.ok) {
        const data: unknown = await res.json();
        if (data && typeof data === "object") {
          setShippingConfigState(sanitizeShippingConfig(data as Partial<ShippingConfig>));
        }
      }
    } catch {
      // Silencioso: mantiene la configuración inicial en memoria
    }
  }, []);

  return (
    <ShippingConfigContext.Provider
      value={{ shippingConfig, setShippingConfig, refreshShippingConfig }}
    >
      {children}
    </ShippingConfigContext.Provider>
  );
}

export function useShippingConfig(): ShippingConfigContextValue {
  return useContext(ShippingConfigContext);
}
