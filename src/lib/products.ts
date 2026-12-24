import { Product, Category } from "@/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import localProductsData from "../../data/products.json";

export const CURRENT_CATALOG_VERSION = 9;
export const DIRECT_BLOB_PRODUCTS_URL = "https://ek73dobkmkhaebws.public.blob.vercel-storage.com/data/products.json";

export const CATEGORIES: Category[] = [
  { id: "todos", name: "Todos los sublimables", slug: "todos" },
  { id: "agendas", name: "Agendas Sublimables", slug: "agendas" },
  { id: "libretas", name: "Libretas y Cuadernos", slug: "libretas" },
  { id: "blocks-planners", name: "Blocks y Planners", slug: "blocks-planners" },
  { id: "kits-promos", name: "Kits Mayoristas", slug: "kits-promos" },
  { id: "especiales", name: "Especiales", slug: "especiales" },
  { id: "outlet", name: "Outlet", slug: "outlet" },
];

export function sanitizeProduct(p: Product): Product {
  if (!p) return p;
  const sanitized = { ...p };
  if (sanitized.id === "200000115" || sanitized.slug === "recetario-infantil-sublimable1" || sanitized.slug === "cuadernola-21x30") {
    sanitized.slug = "cuadernola-21x30-sublimable";
    sanitized.name = "Cuadernola 21x30";
  }
  if (sanitized.id === "1789421738409" || sanitized.slug === "recetario-ifantil") {
    sanitized.name = "Recetario Infantil";
    sanitized.slug = "recetario-infantil";
  }
  if (sanitized.id === "1789422872854" || sanitized.slug === "semanal-vertival-flor") {
    sanitized.slug = "semanal-vertical-flor";
  }
  if (sanitized.id === "200000056" || sanitized.slug === "copia-de-block-sublimable-10x15cm-con-renglones" || sanitized.slug === "block-10x15cm-con-renglones-sublimable") {
    sanitized.slug = "block-sublimable-10x15cm-con-renglones";
  }

  // Categorías canónicas
  if (sanitized.id === "1788710173894" || sanitized.slug === "kit-x10") {
    sanitized.category = "kits-promos";
  }
  if (sanitized.id === "1789423787179" || sanitized.slug === "pack-2-tapas") {
    sanitized.category = "especiales";
  }
  if (sanitized.id === "1791502904780" || sanitized.slug === "planner-rombos") {
    sanitized.category = "blocks-planners";
  }
  if (sanitized.id === "1795779077935" || sanitized.slug === "marcador-sublimable-x10") {
    sanitized.category = "especiales";
  }
  if (sanitized.id === "1795778943249" || sanitized.slug === "calendario-sublimable-x-20") {
    sanitized.category = "especiales";
  }

  if ((sanitized.description || "").trim().length < 150) {
    const localMatch = (localProductsData as Product[]).find((lp) => lp.id === sanitized.id);
    if (
      localMatch &&
      localMatch.description &&
      localMatch.description.trim().length > (sanitized.description || "").trim().length
    ) {
      sanitized.description = localMatch.description;
    }
  }

  if (sanitized.description && /cartunina/i.test(sanitized.description)) {
    sanitized.description = sanitized.description.replace(/cartunina/gi, "cartulina");
  }

  // Heredar interiorOptions por defecto desde localProductsData solo si el producto remoto aún no tiene el campo definido
  if (sanitized.interiorOptions === undefined) {
    const localMatch = (localProductsData as Product[]).find(
      (lp) => lp.id === sanitized.id || lp.slug === sanitized.slug
    );
    if (localMatch?.interiorOptions && localMatch.interiorOptions.length > 0) {
      sanitized.interiorOptions = localMatch.interiorOptions;
    }
  }

  return sanitized;
}

export const INITIAL_PRODUCTS: Product[] = (localProductsData as Product[]).map(sanitizeProduct);

const LOCAL_PRODUCTS_KEY = "kamaluso_custom_products";
const DELETED_PRODUCTS_KEY = "kamaluso_deleted_product_ids";
const CATALOG_VERSION_KEY = "kamaluso_catalog_version";

function getLocalStoredProducts(): Product[] | null {
  if (typeof window === "undefined") return null;

  // Limpiar memoria local del navegador si la versión del catálogo cambió a borrón cero (Versión 3+)
  const savedVersion = localStorage.getItem(CATALOG_VERSION_KEY);
  if (!savedVersion || Number(savedVersion) < CURRENT_CATALOG_VERSION) {
    localStorage.removeItem(LOCAL_PRODUCTS_KEY);
    localStorage.removeItem(DELETED_PRODUCTS_KEY);
    localStorage.setItem(CATALOG_VERSION_KEY, String(CURRENT_CATALOG_VERSION));
    return null;
  }

  const stored = localStorage.getItem(LOCAL_PRODUCTS_KEY);
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((p): p is Product => Boolean(p && typeof p === "object" && p.id && p.name));
  } catch (e) {
    return null;
  }
}

function saveLocalStoredProducts(products: Product[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));
}

function getDeletedProductIds(): string[] {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(DELETED_PRODUCTS_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored) as string[];
  } catch (e) {
    return [];
  }
}

function saveDeletedProductId(id: string): void {
  if (typeof window === "undefined") return;
  const list = getDeletedProductIds();
  if (!list.includes(id)) {
    list.push(id);
    localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(list));
  }
}

function removeDeletedProductId(id: string): void {
  if (typeof window === "undefined") return;
  const list = getDeletedProductIds().filter((dId) => dId !== id);
  localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(list));
}

export function ensureCompleteCatalog(remoteProducts: Product[]): Product[] {
  if (!Array.isArray(remoteProducts) || remoteProducts.length === 0) {
    return [...INITIAL_PRODUCTS];
  }
  // Si el catálogo remoto quedó truncado accidentalmente (ej. 1 solo producto por cold-start),
  // reconstruir sobre INITIAL_PRODUCTS preservando los cambios de los productos presentes en remoteProducts
  if (remoteProducts.length <= 1 && INITIAL_PRODUCTS.length > 1) {
    const remoteMap = new Map<string, Product>();
    remoteProducts.forEach((p) => {
      if (p && p.id) remoteMap.set(p.id, sanitizeProduct(p));
    });
    const merged = INITIAL_PRODUCTS.map((base) => remoteMap.get(base.id) || sanitizeProduct(base));
    remoteProducts.forEach((p) => {
      if (p && p.id && !INITIAL_PRODUCTS.some((base) => base.id === p.id)) {
        merged.unshift(sanitizeProduct(p));
      }
    });
    return merged;
  }
  return remoteProducts.map(sanitizeProduct);
}

function mergeWithLocal(remoteProducts: Product[], localProducts: Product[] | null): Product[] {
  const deletedIds = getDeletedProductIds();
  const productMap = new Map<string, Product>();
  const completeRemote = ensureCompleteCatalog(remoteProducts);

  if (Array.isArray(completeRemote)) {
    completeRemote.forEach((p) => {
      if (p && p.id && !deletedIds.includes(p.id)) {
        const sp = sanitizeProduct(p); productMap.set(sp.id, sp);
      }
    });
  }

  if (localProducts && localProducts.length > 0) {
    localProducts.forEach((lp) => {
      if (lp && lp.id && !deletedIds.includes(lp.id)) {
        const slp = sanitizeProduct(lp); productMap.set(slp.id, slp);
      }
    });
  }

  return Array.from(productMap.values());
}

export async function getAllProducts(forceFresh = false): Promise<Product[]> {
  const localStored = getLocalStoredProducts();

  // 1. En el SERVIDOR (Vercel Serverless / Node.js): Leer de memoria o directo de CDN (0 Advanced Requests)
  if (typeof window === "undefined") {
    try {
      const memoryCache = (globalThis as any).__kamaluso_products_cache__;
      if (!forceFresh && memoryCache && Array.isArray(memoryCache.products) && memoryCache.products.length > 1) {
        return mergeWithLocal(memoryCache.products, localStored);
      }

      // Si la memoria está fría (primer arranque de lambda), fetch directo al CDN de Blob (Simple Request 100% GRATIS)
      const targetBlobUrl = memoryCache?.blobUrl || DIRECT_BLOB_PRODUCTS_URL;
      const res = forceFresh
        ? await fetch(`${targetBlobUrl}?t=${Date.now()}`, { cache: "no-store" })
        : await fetch(targetBlobUrl, { next: { revalidate: 86400, tags: ["products"] } });
      if (res.ok) {
        const rawCloudProducts = await res.json();
        if (Array.isArray(rawCloudProducts) && rawCloudProducts.length > 0) {
          const cloudProducts = ensureCompleteCatalog(rawCloudProducts);
          if (!(globalThis as any).__kamaluso_products_cache__) {
            (globalThis as any).__kamaluso_products_cache__ = {
              products: cloudProducts,
              blobUrl: targetBlobUrl,
              lastFetched: Date.now(),
            };
          } else {
            (globalThis as any).__kamaluso_products_cache__.products = cloudProducts;
            (globalThis as any).__kamaluso_products_cache__.blobUrl = targetBlobUrl;
            (globalThis as any).__kamaluso_products_cache__.lastFetched = Date.now();
          }
          return mergeWithLocal(cloudProducts, localStored);
        }
      }
    } catch (memErr) {
      console.warn("Servidor: error leyendo cache/CDN en memoria", memErr);
    }
  }

  // 2. Supabase si está activo
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (!error && data && data.length > 0) {
        return mergeWithLocal(data as Product[], localStored);
      }
    } catch (e) {
      console.warn("Supabase fetch failed, fallbacking", e);
    }
  }

  // 3. En el NAVEGADOR (Cliente): Consultar la API Route /api/products (0 Advanced Requests)
  if (typeof window !== "undefined") {
    try {
      const res = forceFresh
        ? await fetch("/api/products?fresh=1", { cache: "no-store" })
        : await fetch(`/api/products`);
      if (res.ok) {
        const cloudProducts = await res.json();
        if (Array.isArray(cloudProducts)) {
          return mergeWithLocal(cloudProducts, localStored);
        }
      }
    } catch (e) {
      console.warn("Cliente: Error al obtener productos de /api/products", e);
    }
  }

  return mergeWithLocal(INITIAL_PRODUCTS, localStored);
}


export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  const products = await getAllProducts();
  const direct = products.find((p) => p.slug === slug);
  if (direct) return direct;

  // Redirección y compatibilidad con slugs anteriores
  if (slug === "recetario-infantil-sublimable1" || slug === "cuadernola-21x30") {
    return products.find((p) => p.slug === "cuadernola-21x30-sublimable");
  }
  if (slug === "recetario-ifantil") {
    return products.find((p) => p.slug === "recetario-infantil");
  }
  if (slug === "semanal-vertival-flor") {
    return products.find((p) => p.slug === "semanal-vertical-flor");
  }
  if (slug === "copia-de-block-sublimable-10x15cm-con-renglones" || slug === "block-10x15cm-con-renglones-sublimable") {
    return products.find((p) => p.slug === "block-sublimable-10x15cm-con-renglones");
  }

  // Coincidencia exacta normalizada sin substring matching para evitar soft-404 infinitos
  const normTarget = slug.toLowerCase().replace(/[^a-z0-9]/g, "");
  return products.find((p) => {
    const normP = p.slug.toLowerCase().replace(/[^a-z0-9]/g, "");
    return normP === normTarget;
  });
}

export async function getProductsByCategory(categorySlug: string): Promise<Product[]> {
  const products = await getAllProducts();
  if (categorySlug === "todos" || !categorySlug) return products;
  return products.filter((p) => p.category === categorySlug);
}

export async function generateUniqueSlug(baseSlug: string, currentId?: string): Promise<string> {
  const products = await getAllProducts();
  let slug = baseSlug;
  let counter = 1;
  while (products.some((p) => p.slug === slug && p.id !== currentId)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  return slug;
}

// Operaciones CRUD para el Panel de Administración

export async function saveProduct(product: Partial<Product>): Promise<Product> {
  const id = product.id || String(Date.now());
  const initialSlug = product.slug || id;
  const uniqueSlug = await generateUniqueSlug(initialSlug, id);
  
  const fullProduct: Product = {
    id,
    name: product.name || "Nuevo Producto",
    slug: uniqueSlug,
    description: product.description || "",
    price: product.price !== undefined && product.price !== null ? Number(product.price) : 0,
    comparativePrice: product.comparativePrice ? Number(product.comparativePrice) : undefined,
    currency: "UYU",
    category: product.category || "agendas",
    badge: product.badge,
    hasPromoKit: product.hasPromoKit !== undefined ? product.hasPromoKit : false,
    promoKitSlug: product.promoKitSlug || undefined,
    inStock: product.inStock !== undefined ? product.inStock : true,
    images: product.images && product.images.length > 0 ? product.images : [],
    ...(product.interiorOptions !== undefined
      ? { interiorOptions: product.interiorOptions }
      : {}),
  };

  // Revertir eliminación si existía previamente
  removeDeletedProductId(id);

  // 1. Guardar de forma inmediata e incondicional en localStorage
  let localProducts = getLocalStoredProducts() || [];
  const idx = localProducts.findIndex((p) => p.id === fullProduct.id);
  if (idx >= 0) {
    localProducts[idx] = fullProduct;
  } else {
    localProducts = [fullProduct, ...localProducts];
  }
  saveLocalStoredProducts(localProducts);

  // 2. Guardar en Supabase si está activo
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from("products").upsert({
        id: fullProduct.id,
        name: fullProduct.name,
        slug: fullProduct.slug,
        description: fullProduct.description,
        price: fullProduct.price,
        comparative_price: fullProduct.comparativePrice,
        currency: fullProduct.currency,
        category: fullProduct.category,
        badge: fullProduct.badge,
        has_promo_kit: fullProduct.hasPromoKit,
        in_stock: fullProduct.inStock,
        images: fullProduct.images,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Error al guardar en Supabase", err);
    }
  }

  // 3. Guardar en la Nube de Vercel Blob vía API Route
  try {
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fullProduct),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.products && Array.isArray(data.products)) {
        saveLocalStoredProducts(data.products);
      }
    } else {
      const errData = await res.json().catch(() => ({}));
      console.warn("Aviso al persistir en nube:", errData);
    }
  } catch (e) {
    console.error("Error al guardar producto en Vercel Blob Cloud", e);
  }

  return fullProduct;
}

export async function saveProductsOrder(orderedProducts: Product[]): Promise<boolean> {
  // 1. Guardar localmente de inmediato
  saveLocalStoredProducts(orderedProducts);

  // 2. Persistir array completo en Vercel Blob
  try {
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderedProducts),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.products && Array.isArray(data.products)) {
        saveLocalStoredProducts(data.products);
      }
      return true;
    }
  } catch (e) {
    console.error("Error al guardar orden en Vercel Blob Cloud", e);
  }

  return true;
}

export async function deleteProduct(id: string): Promise<boolean> {
  saveDeletedProductId(id);

  let localProducts = getLocalStoredProducts() || [];
  localProducts = localProducts.filter((p) => p.id !== id);
  saveLocalStoredProducts(localProducts);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from("products").delete().eq("id", id);
    } catch (e) {}
  }

  try {
    await fetch(`/api/products?id=${id}`, {
      method: "DELETE",
    });
  } catch (e) {
    console.error("Error al eliminar producto en Vercel Blob Cloud", e);
  }

  return true;
}
