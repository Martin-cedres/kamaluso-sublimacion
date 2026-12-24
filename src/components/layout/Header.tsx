"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ShoppingCart, Menu, X, Search, ArrowRight, ExternalLink, Instagram, User } from "lucide-react";
import { useCart } from "@/components/cart/CartContext";
import { KAMALUSO_TRACKING_BASE_URL } from "@/lib/tracking-url";
import { Product } from "@/types";

const LOGO_URL = "/logo-header.png";

let clientProductsCache: Product[] | null = null;

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function HeaderSearchInput() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [products, setProducts] = useState<Product[]>(() => clientProductsCache || []);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  // Cargar lista de productos solo bajo demanda (al interactuar con el buscador para no penalizar PageSpeed/TBT)
  const ensureProductsLoaded = React.useCallback(() => {
    if (clientProductsCache && clientProductsCache.length > 0) {
      if (products.length === 0) setProducts(clientProductsCache);
      return;
    }

    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          clientProductsCache = data;
          setProducts(data);
        }
      })
      .catch(() => {});
  }, [products.length]);

  // Cerrar desplegable si se hace clic fuera
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const normalizedQuery = normalizeSearchText(query.trim());
  const matchingProducts = normalizedQuery
    ? products.filter(
        (p) =>
          normalizeSearchText(p.name).includes(normalizedQuery) ||
          normalizeSearchText(p.description).includes(normalizedQuery) ||
          normalizeSearchText(p.category).includes(normalizedQuery)
      )
    : [];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    setIsOpen(true);

    if (pathname === "/") {
      const params = new URLSearchParams(window.location.search);
      if (val.trim()) {
        params.set("q", val);
      } else {
        params.delete("q");
      }
      router.replace(`/?${params.toString()}`, { scroll: false });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsOpen(false);

    if (pathname === "/") {
      const params = new URLSearchParams(window.location.search);
      if (query.trim()) params.set("q", query);
      else params.delete("q");
      router.replace(`/?${params.toString()}#catalogo`, { scroll: false });

      setTimeout(() => {
        const el = document.getElementById("catalogo");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 50);
    } else {
      router.push(`/?q=${encodeURIComponent(query)}#catalogo`);
    }
  };

  const handleViewAllResults = () => {
    setIsOpen(false);
    if (pathname === "/") {
      const params = new URLSearchParams(window.location.search);
      if (query.trim()) params.set("q", query);
      router.replace(`/?${params.toString()}#catalogo`, { scroll: false });

      setTimeout(() => {
        const el = document.getElementById("catalogo");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 50);
    } else {
      router.push(`/?q=${encodeURIComponent(query)}#catalogo`);
    }
  };

  return (
    <div ref={dropdownRef} className="relative w-full">
      <form
        onSubmit={handleSearchSubmit}
        className="relative w-full"
        {...({
          toolname: "searchProducts",
          tooldescription: "Buscar insumos de papelería sublimable en Kamaluso Uruguay",
        } as Record<string, string>)}
      >
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          type="text"
          value={query}
          aria-label="Buscar productos e insumos"
          onFocus={() => {
            ensureProductsLoaded();
            setIsOpen(true);
          }}
          onMouseEnter={ensureProductsLoaded}
          onChange={(e) => {
            ensureProductsLoaded();
            handleSearchChange(e);
          }}
          placeholder="Buscar agendas, cuadernos, insumos..."
          {...({
            toolparamdescription: "Término de búsqueda de productos e insumos",
          } as Record<string, string>)}
          className="w-full pl-10 pr-8 py-2 text-xs sm:text-sm bg-slate-100/90 hover:bg-slate-100 focus:bg-white border border-slate-200/80 focus:border-brand-500 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition-all text-slate-800 placeholder:text-slate-400 shadow-inner"
        />
        {query && (
          <button
            type="button"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
              if (pathname === "/") {
                const params = new URLSearchParams(window.location.search);
                params.delete("q");
                router.replace(`/?${params.toString()}`, { scroll: false });
              }
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {/* Desplegable Flotante de Sugerencias en Tiempo Real */}
      {isOpen && query.trim().length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden animate-fadeIn">
          {matchingProducts.length > 0 ? (
            <div>
              <div className="p-2 space-y-1 max-h-80 overflow-y-auto">
                {matchingProducts.slice(0, 5).map((prod) => (
                  <Link
                    key={prod.id}
                    href={`/p/${prod.slug}`}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between p-2 hover:bg-brand-50/70 rounded-xl transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-10 h-10 bg-slate-50 rounded-lg overflow-hidden border border-slate-100 flex-shrink-0">
                        <Image
                          src={prod.images && prod.images.length > 0 && prod.images[0] ? prod.images[0] : "/agenda_fondo_kamaluso.jpg"}
                          alt={prod.name}
                          fill
                          className="object-contain p-0.5"
                          unoptimized
                        />
                      </div>
                      <div className="text-left min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-brand-600 transition-colors truncate">
                          {prod.name}
                        </h4>
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">
                          {prod.category}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-black text-slate-900 ml-2 flex-shrink-0">
                      ${prod.price} UYU
                    </span>
                  </Link>
                ))}
              </div>

              <button
                type="button"
                onClick={handleViewAllResults}
                className="w-full py-2.5 px-4 bg-slate-50 hover:bg-brand-100 text-brand-700 text-xs font-extrabold text-center border-t border-slate-100 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Ver los {matchingProducts.length} resultados en el catálogo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="p-4 text-center text-xs text-slate-500 font-medium">
              No se encontraron productos para "<strong className="text-slate-800">{query}</strong>"
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function hasCustomerSessionHint(): boolean {
  return (
    typeof document !== "undefined" &&
    document.cookie
      .split(";")
      .some((c) => c.trim().startsWith("kamaluso_customer_hint=1"))
  );
}

export function Header() {
  const pathname = usePathname();
  const { totalItems, setIsCartOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [customerSession, setCustomerSession] = useState<{
    email: string;
    name?: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const loadSession = (force = false) => {
      if (!force && !hasCustomerSessionHint()) {
        setCustomerSession(null);
        return;
      }

      fetch("/api/customer/auth/session", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active) return;
          if (data?.authenticated && data?.session) {
            setCustomerSession(data.session);
          } else {
            setCustomerSession(null);
          }
        })
        .catch(() => {});
    };

    const handleAuthChanged = () => loadSession(true);

    loadSession(false);
    window.addEventListener("kamaluso-customer-auth-changed", handleAuthChanged);
    return () => {
      active = false;
      window.removeEventListener("kamaluso-customer-auth-changed", handleAuthChanged);
    };
  }, []);

  const firstName = customerSession?.name
    ? customerSession.name.trim().split(/\s+/)[0]
    : null;

  if (pathname?.startsWith("/checkout")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm">
      {/* Top Announcement Bar - Aclaración B2B e Insumos + Publicidad B2C */}
      <div className="bg-slate-900 text-white text-[11px] py-1.5 px-4 font-semibold border-b border-slate-800" data-nosnippet>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1 text-center sm:text-left">
          <div className="flex items-center gap-2 justify-center sm:justify-start">
            <span className="bg-pink-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
              B2B Sublimación
            </span>
            <span className="text-slate-300">
              Venta de insumos e interiores sublimables para revendedores en Uruguay.
            </span>
          </div>
          <a
            href="https://www.papeleriapersonalizada.uy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-pink-300 hover:text-white transition-colors flex items-center gap-1 font-bold text-[11px] justify-center sm:justify-end"
            title="Ir a nuestra tienda minorista de regalos ya personalizados"
          >
            <span>🎁 ¿Buscas productos ya personalizados? Visita www.papeleriapersonalizada.uy</span>
            <ExternalLink className="w-3 h-3 text-pink-400" />
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-3 sm:py-0 sm:h-20 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
        <div className="w-full sm:w-auto flex items-center justify-between gap-4">
          {/* Logo Brand con Icono Oficial */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group">
            <div className="relative w-9 h-9 sm:w-11 sm:h-11 flex-shrink-0 transition-transform group-hover:scale-105">
              <Image
                src={LOGO_URL}
                alt="Kamaluso Sublimación Logo"
                fill
                sizes="(max-width: 640px) 36px, 44px"
                className="object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-lg sm:text-2xl text-slate-900 tracking-wider font-heading leading-tight">
                KAMALUSO
              </span>
              <span className="text-[9px] sm:text-[10px] uppercase font-bold text-brand-600 tracking-widest block">
                Papelería Sublimable
              </span>
            </div>
          </Link>

          {/* Cart & Menu Actions en Móvil */}
          <div className="flex sm:hidden items-center gap-2">
            <Link
              href="/mi-cuenta"
              className="relative bg-slate-100 hover:bg-slate-200 text-slate-700 p-2.5 rounded-xl transition-all flex items-center justify-center"
              aria-label="Mi Cuenta y Mis Pedidos"
              title={customerSession ? `Mi Cuenta (${firstName || customerSession.email})` : "Mi Cuenta"}
            >
              <User className="w-4 h-4" />
              {customerSession && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
              )}
            </Link>

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative bg-brand-500 hover:bg-brand-600 text-white p-2.5 rounded-xl transition-all shadow flex items-center gap-1.5"
              aria-label="Abrir carrito"
            >
              <ShoppingCart className="w-4 h-4" />
              {totalItems > 0 && (
                <span className="bg-white text-brand-700 font-extrabold text-[11px] w-4 h-4 rounded-full flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900"
              aria-label="Menú móvil"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Buscador Integrado en el Navbar */}
        <div className="w-full sm:flex-1 sm:max-w-md my-1 sm:my-0">
          <Suspense fallback={<div className="h-9 bg-slate-100 rounded-full animate-pulse" />}>
            <HeaderSearchInput />
          </Suspense>
        </div>

        {/* Navigation Desktop & Actions */}
        <div className="hidden sm:flex items-center gap-5">
          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-5 font-semibold text-xs text-slate-600">
            <Link href="/" className="hover:text-brand-600 transition-colors">
              Inicio
            </Link>
            <Link href="/mayoristas" className="hover:text-emerald-700 font-bold text-emerald-600 transition-colors">
              Mayoristas
            </Link>
            <Link href="/guia-sublimacion-papeleria" className="hover:text-brand-600 transition-colors">
              Guía Sublimado
            </Link>
            <Link href="/recursos" className="hover:text-brand-600 transition-colors">
              Plantillas Gratis
            </Link>
            <a
              href={KAMALUSO_TRACKING_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-brand-600 transition-colors inline-flex items-center gap-1"
            >
              <span>Seguí tu pedido</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
            <Link href="/contacto" className="hover:text-brand-600 transition-colors">
              Contacto
            </Link>
          </nav>

          {/* Enlace directo a Instagram */}
          <a
            href="https://www.instagram.com/kamaluso_sanjose/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 text-slate-500 hover:text-pink-600 hover:bg-pink-50 rounded-xl transition-all"
            title="Síguenos en Instagram @kamaluso_sanjose"
            aria-label="Instagram @kamaluso_sanjose"
          >
            <Instagram className="w-5 h-5" />
          </a>

          <Link
            href="/mi-cuenta"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-brand-300 bg-slate-50 hover:bg-brand-50/50 text-slate-700 hover:text-brand-700 transition-all text-xs font-bold flex-shrink-0"
            title={customerSession ? `Sesión iniciada: ${customerSession.email}` : "Ingresar a Mi Cuenta y Mis Pedidos"}
          >
            <User className="w-4 h-4 text-brand-600" />
            <span className="max-w-[96px] truncate">
              {customerSession ? firstName || "Mi Cuenta" : "Mi Cuenta"}
            </span>
            {customerSession && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
            )}
          </Link>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative bg-brand-500 hover:bg-brand-600 active:scale-95 text-white px-4 py-2.5 rounded-2xl transition-all shadow-md flex items-center gap-2 flex-shrink-0"
            aria-label="Abrir carrito"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="font-bold text-xs">Carrito</span>
            {totalItems > 0 && (
              <span className="bg-white text-brand-700 font-extrabold text-xs w-5 h-5 rounded-full flex items-center justify-center shadow">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <nav aria-label="Navegación móvil" className="sm:hidden bg-white border-b border-slate-100 px-4 py-4 space-y-2 font-semibold text-slate-700">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 hover:text-brand-600 text-sm border-b border-slate-50"
          >
            Inicio
          </Link>
          <Link
            href="/mayoristas"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-emerald-700 hover:text-emerald-800 text-sm font-bold border-b border-slate-50"
          >
            🏢 Portal Mayoristas (B2B)
          </Link>
          <Link
            href="/guia-sublimacion-papeleria"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-amber-800 hover:text-amber-900 text-sm font-bold border-b border-slate-50"
          >
            🔥 Guía de Sublimación (170º/120s)
          </Link>
          <Link
            href="/emprender-en-papeleria-sublimable"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-purple-700 hover:text-purple-800 text-sm font-bold border-b border-slate-50"
          >
            💡 Emprender con Agendas (+200% margen)
          </Link>
          <Link
            href="/recursos"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 hover:text-brand-600 text-sm font-bold text-brand-600 border-b border-slate-50"
          >
            🎁 Plantillas & Descargables
          </Link>
          <a
            href={KAMALUSO_TRACKING_BASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between py-2 hover:text-brand-600 text-sm font-bold text-pink-600 border-b border-slate-50"
          >
            <span>📦 Seguí tu pedido</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>
          <Link
            href="/mi-cuenta"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between py-2 text-brand-700 hover:text-brand-800 text-sm font-extrabold border-b border-slate-50"
          >
            <span className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>{customerSession ? `Mi Cuenta (${firstName || "Activa"})` : "Mi Cuenta y Mis Pedidos"}</span>
            </span>
            {customerSession && (
              <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                Activa
              </span>
            )}
          </Link>
          <Link
            href="/contacto"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 hover:text-brand-600 text-sm"
          >
            Contacto
          </Link>
          <a
            href="https://www.instagram.com/kamaluso_sanjose/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 py-2 text-pink-600 hover:text-pink-700 text-sm font-bold border-t border-slate-100 pt-3"
          >
            <Instagram className="w-4 h-4" />
            <span>Seguinos en Instagram (@kamaluso_sanjose)</span>
          </a>
        </nav>
      )}
    </header>
  );
}
