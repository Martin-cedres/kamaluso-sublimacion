"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SiteNoticeConfig } from "@/types";
import { DemandTopBar } from "@/components/notice/DemandTopBar";
import { DemandPopupModal } from "@/components/notice/DemandPopupModal";

const DISMISS_STORAGE_KEY = "kamaluso_site_notice_dismissed_v1";

interface DismissRecord {
  dismissedAt: number;
  version: number;
}

export interface SiteNoticeExperienceProps {
  initialNotice: SiteNoticeConfig;
}

function shouldAutoOpenPopup(activeNotice: SiteNoticeConfig): boolean {
  if (!activeNotice.enabled || !activeNotice.showPopup) {
    return false;
  }

  if (activeNotice.cooldownHours === 0) {
    return true;
  }

  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return true;

    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as Partial<DismissRecord>).dismissedAt !== "number" ||
      typeof (parsed as Partial<DismissRecord>).version !== "number"
    ) {
      return true;
    }

    const record = parsed as DismissRecord;
    if (record.version !== activeNotice.version) {
      return true;
    }

    return Date.now() - record.dismissedAt >= activeNotice.cooldownHours * 3600 * 1000;
  } catch {
    return true;
  }
}

export function SiteNoticeExperience({ initialNotice }: SiteNoticeExperienceProps) {
  const pathname = usePathname();
  const isExcludedRoute = Boolean(
    pathname?.startsWith("/admin") || pathname?.startsWith("/checkout")
  );

  const [notice, setNotice] = useState<SiteNoticeConfig>(initialNotice);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const hasAutoOpenedRef = useRef(false);

  useEffect(() => {
    setNotice(initialNotice);
  }, [initialNotice]);

  useEffect(() => {
    if (isExcludedRoute) {
      setIsPopupOpen(false);
      return;
    }

    let isCancelled = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const clearPendingTimer = () => {
      if (timerId !== undefined) {
        clearTimeout(timerId);
        timerId = undefined;
      }
    };

    const scheduleAutoOpen = (targetNotice: SiteNoticeConfig) => {
      clearPendingTimer();

      if (targetNotice.cooldownHours === 0 && hasAutoOpenedRef.current) {
        return;
      }

      if (shouldAutoOpenPopup(targetNotice)) {
        timerId = setTimeout(() => {
          timerId = undefined;
          if (!isCancelled) {
            hasAutoOpenedRef.current = true;
            setIsPopupOpen(true);
          }
        }, 300);
      } else {
        setIsPopupOpen(false);
      }
    };

    // Programar apertura inmediata (300ms) con la configuración SSR inicial
    scheduleAutoOpen(initialNotice);

    return () => {
      isCancelled = true;
      clearPendingTimer();
    };
  }, [isExcludedRoute, initialNotice]);

  const handleClosePopup = useCallback(() => {
    try {
      const payload: DismissRecord = {
        dismissedAt: Date.now(),
        version: notice.version,
      };
      window.localStorage.setItem(DISMISS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar errores de almacenamiento (modo privado o cuota excedida)
    }
    setIsPopupOpen(false);
  }, [notice.version]);

  const handlePrimaryAction = useCallback(() => {
    handleClosePopup();
    if (pathname === "/") {
      const catalogEl = document.getElementById("catalogo");
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [handleClosePopup, pathname]);

  if (isExcludedRoute || !notice.enabled) {
    return null;
  }

  return (
    <>
      {notice.showTopBar && (
        <DemandTopBar
          notice={notice}
          onOpenDetails={() => setIsPopupOpen(true)}
        />
      )}
      <DemandPopupModal
        notice={notice}
        isOpen={isPopupOpen}
        onClose={handleClosePopup}
        onPrimaryAction={handlePrimaryAction}
      />
    </>
  );
}
