"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Product, Order, OrderStatus, Customer, ShippingConfig } from "@/types";
import { DEFAULT_SHIPPING_CONFIG } from "@/lib/shipping-config";
import { getAllProducts, deleteProduct, saveProduct, saveProductsOrder, CATEGORIES } from "@/lib/products";
import { ResourceItem, getAllResources, deleteResource } from "@/lib/resources";
import { getAllOrders, updateOrderStatus, deleteOrder } from "@/lib/orders";
import { getAllCustomers, deleteCustomer, buildUnifiedCustomersList } from "@/lib/customers";
import { setLocalAdminUser, removeLocalAdminUser, AdminUser } from "@/lib/auth";
import { exportOrdersToCsv, exportCustomersToCsv } from "@/lib/csv-export";
import { getKamalusoTrackingUrl } from "@/lib/tracking-url";
import ProductModal from "@/components/admin/ProductModal";
import ResourceModal from "@/components/admin/ResourceModal";
import ShippingLabelModal from "@/components/admin/ShippingLabelModal";
import OrderSummaryModal from "@/components/admin/OrderSummaryModal";
import VisualReorderModal from "@/components/admin/VisualReorderModal";
import ManualOrderModal from "@/components/admin/ManualOrderModal";
import CustomerModal from "@/components/admin/CustomerModal";
import CustomerHistoryModal from "@/components/admin/CustomerHistoryModal";
import SiteNoticePanel from "@/components/admin/SiteNoticePanel";
import ShippingConfigPanel from "@/components/admin/ShippingConfigPanel";
import NewsletterPanel from "@/components/admin/NewsletterPanel";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  LogOut,
  Package,
  CheckCircle2,
  XCircle,
  FileText,
  Download,
  ExternalLink,
  ShieldCheck,
  Layers,
  Printer,
  ShoppingBag,
  Eye,
  Clock,
  Truck,
  CheckCircle,
  AlertTriangle,
  X,
  Phone,
  Mail,
  MapPin,
  DollarSign,
  ArrowUpDown,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Users,
  UserCheck,
  Lock,
  Database,
  Loader2,
  Megaphone,
} from "lucide-react";

const getOrderShippingCost = (o: Order): number => {
  if (typeof (o as any).shippingCost === "number" && !Number.isNaN((o as any).shippingCost)) {
    return (o as any).shippingCost;
  }
  const ship = (o.shippingMethodName || "").toLowerCase();
  if ((ship.includes("correo") || ship.includes("cotmi")) && ship.includes("domicilio")) {
    return 200;
  }
  return 0;
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  
  // Tab Activa: "products" | "resources" | "orders" | "customers" | "notice" | "shipping" | "newsletter"
  const [activeTab, setActiveTab] = useState<"products" | "resources" | "orders" | "customers" | "notice" | "shipping" | "newsletter">("products");
  const [noticeEnabled, setNoticeEnabled] = useState<boolean | null>(null);
  const [adminShippingConfig, setAdminShippingConfig] = useState<ShippingConfig>(DEFAULT_SHIPPING_CONFIG);

  // State Etiquetas de Envío & Resumen de Pedido A4
  const [isLabelModalOpen, setIsLabelModalOpen] = useState(false);
  const [selectedOrderForLabel, setSelectedOrderForLabel] = useState<Order | null>(null);
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [selectedOrderForSummary, setSelectedOrderForSummary] = useState<Order | null>(null);
  const [isVisualReorderOpen, setIsVisualReorderOpen] = useState(false);
  const [isManualOrderModalOpen, setIsManualOrderModalOpen] = useState(false);
  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);

  // State Productos
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("todos");
  const [productSortBy, setProductSortBy] = useState<"recientes" | "precio-asc" | "precio-desc" | "nombre">("recientes");
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);

  // State Recursos
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [resourceSearchQuery, setResourceSearchQuery] = useState("");
  const [isLoadingResources, setIsLoadingResources] = useState(true);
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [resourceToEdit, setResourceToEdit] = useState<ResourceItem | null>(null);

  // State Pedidos / Ventas
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("todos");
  const [orderMonthFilter, setOrderMonthFilter] = useState("todos");
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [selectedOrderModal, setSelectedOrderModal] = useState<Order | null>(null);

  // State Estado Base de Datos / Migración Supabase
  const [dbStatus, setDbStatus] = useState<{
    supabaseConfigured: boolean;
    tablesReady: boolean;
    activeEngine: "supabase" | "blob";
    blobOrdersCount: number;
    blobCustomersCount: number;
    supabaseOrdersCount: number;
    supabaseCustomersCount: number;
  } | null>(null);
  const [isMigratingDb, setIsMigratingDb] = useState(false);

  // State Clientes Registrados
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [selectedCustomerForOrder, setSelectedCustomerForOrder] = useState<Customer | null>(null);
  const [selectedCustomerForLabel, setSelectedCustomerForLabel] = useState<Customer | null>(null);
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState<Customer | null>(null);
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);

  // State Reordenamiento de Productos
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [orderToastMessage, setOrderToastMessage] = useState<string | null>(null);
  const [draggedProductId, setDraggedProductId] = useState<string | null>(null);
  const [dragOverProductId, setDragOverProductId] = useState<string | null>(null);

  const handleMoveProduct = async (productId: string, direction: "up" | "down") => {
    const currentList = [...products];
    const index = currentList.findIndex((p) => p.id === productId);
    if (index === -1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentList.length) return;

    const temp = currentList[index];
    currentList[index] = currentList[targetIndex];
    currentList[targetIndex] = temp;

    setProducts(currentList);
    setIsSavingOrder(true);
    await saveProductsOrder(currentList);
    setIsSavingOrder(false);
    setOrderToastMessage("✨ Orden por defecto guardado y actualizado en la web");
    setTimeout(() => setOrderToastMessage(null), 3500);
  };

  const handleDirectMove = async (productId: string, targetPosition1Based: number) => {
    const currentList = [...products];
    const fromIndex = currentList.findIndex((p) => p.id === productId);
    if (fromIndex === -1) return;
    const toIndex = Math.max(0, Math.min(currentList.length - 1, targetPosition1Based - 1));
    if (fromIndex === toIndex) return;

    const [movedItem] = currentList.splice(fromIndex, 1);
    currentList.splice(toIndex, 0, movedItem);

    setProducts(currentList);
    setIsSavingOrder(true);
    await saveProductsOrder(currentList);
    setIsSavingOrder(false);
    setOrderToastMessage(`✨ Producto reubicado en la posición #${toIndex + 1}`);
    setTimeout(() => setOrderToastMessage(null), 3500);
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedProductId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverProductId !== id) {
      setDragOverProductId(id);
    }
  };

  const handleDragEnd = () => {
    setDraggedProductId(null);
    setDragOverProductId(null);
  };

  const handleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    setDragOverProductId(null);
    if (!draggedProductId || draggedProductId === targetId) {
      setDraggedProductId(null);
      return;
    }

    const currentList = [...products];
    const fromIndex = currentList.findIndex((p) => p.id === draggedProductId);
    const toIndex = currentList.findIndex((p) => p.id === targetId);

    if (fromIndex === -1 || toIndex === -1) {
      setDraggedProductId(null);
      return;
    }

    const [movedItem] = currentList.splice(fromIndex, 1);
    currentList.splice(toIndex, 0, movedItem);

    setProducts(currentList);
    setDraggedProductId(null);
    setIsSavingOrder(true);
    await saveProductsOrder(currentList);
    setIsSavingOrder(false);
    setOrderToastMessage("✨ Orden del catálogo guardado y actualizado en la web");
    setTimeout(() => setOrderToastMessage(null), 3500);
  };

  const loadData = async () => {
    setIsLoadingProducts(true);
    const data = await getAllProducts(true);
    setProducts(data);
    setIsLoadingProducts(false);
  };

  const loadResourcesData = async () => {
    setIsLoadingResources(true);
    const data = await getAllResources();
    setResources(data);
    setIsLoadingResources(false);
  };

  const loadOrdersData = async () => {
    setIsLoadingOrders(true);
    const data = await getAllOrders();
    setOrders(data);
    setIsLoadingOrders(false);
  };

  const loadCustomersData = async () => {
    setIsLoadingCustomers(true);
    const data = await getAllCustomers();
    setCustomers(data);
    setIsLoadingCustomers(false);
  };

  const loadDbStatus = async () => {
    try {
      const res = await fetch("/api/admin/migrate-supabase", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setDbStatus(data);
      }
    } catch {
      // Ignorar si falla
    }
  };

  const handleMigrateToSupabase = async () => {
    if (
      !confirm(
        "¿Migrar pedidos y clientes actuales desde Vercel Blob hacia Supabase PostgreSQL? (Operación segura e idempotente)"
      )
    ) {
      return;
    }
    setIsMigratingDb(true);
    try {
      const res = await fetch("/api/admin/migrate-supabase", {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        alert(data?.error || "No se pudo completar la migración a Supabase.");
        return;
      }
      setOrderToastMessage(
        `✅ Migración a Supabase completada (${data.migratedOrders} pedidos, ${data.migratedCustomers} clientes)`
      );
      setTimeout(() => setOrderToastMessage(null), 5000);
      await Promise.all([loadOrdersData(), loadCustomersData(), loadDbStatus()]);
    } finally {
      setIsMigratingDb(false);
    }
  };

  const loadNoticeStatus = async () => {
    try {
      const res = await fetch("/api/site-notice?fresh=1", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { enabled?: boolean };
        if (typeof data?.enabled === "boolean") {
          setNoticeEnabled(data.enabled);
        }
      }
    } catch {
      // Ignorar si falla
    }
  };

  useEffect(() => {
    let active = true;

    fetch("/api/admin/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; user?: AdminUser | null } | null) => {
        if (!active) return;
        if (!data?.authenticated || !data?.user) {
          removeLocalAdminUser();
          router.replace("/admin/login");
          return;
        }
        setLocalAdminUser(data.user);
        setAdminUser(data.user);
        loadData();
        loadResourcesData();
        loadOrdersData();
        loadCustomersData();
        loadDbStatus();
        loadNoticeStatus();
      })
      .catch(() => {
        if (!active) return;
        removeLocalAdminUser();
        router.replace("/admin/login");
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } catch {
      // Continuar limpieza local
    }
    removeLocalAdminUser();
    router.push("/admin/login");
  };

  // Acciones Productos
  const handleToggleStock = async (product: Product) => {
    const updated = { ...product, inStock: !product.inStock };
    await saveProduct(updated);
    loadData();
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (confirm(`¿Estás seguro de eliminar el producto "${name}"?`)) {
      await deleteProduct(id);
      loadData();
    }
  };

  // Acciones Pedidos
  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    await updateOrderStatus(orderId, newStatus);
    loadOrdersData();
    if (selectedOrderModal && selectedOrderModal.id === orderId) {
      setSelectedOrderModal((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (confirm(`¿Estás seguro de eliminar el pedido ${orderId}?`)) {
      await deleteOrder(orderId);
      loadOrdersData();
      if (selectedOrderModal?.id === orderId) {
        setSelectedOrderModal(null);
      }
    }
  };

  // Acciones Clientes
  const handleDeleteCustomer = async (id: string, name: string) => {
    if (confirm(`¿Estás seguro de eliminar a "${name}" de la base de clientes registrados?`)) {
      await deleteCustomer(id);
      loadCustomersData();
    }
  };

  // Acciones Recursos
  const handleDeleteResource = async (id: string, title: string) => {
    if (confirm(`¿Estás seguro de eliminar el recurso "${title}"?`)) {
      await deleteResource(id);
      loadResourcesData();
    }
  };

  // Filtrado y ordenamiento de productos
  const filteredProducts = products.filter((p) => {
    if (!p || !p.name) return false;
    const nameStr = p.name || "";
    const descStr = p.description || "";
    const matchesSearch =
      nameStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      descStr.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "todos" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const sortedFilteredProducts = [...filteredProducts].sort((a, b) => {
    if (productSortBy === "precio-asc") return a.price - b.price;
    if (productSortBy === "precio-desc") return b.price - a.price;
    if (productSortBy === "nombre") return (a.name || "").localeCompare(b.name || "");
    return 0;
  });

  // Filtrado de recursos
  const filteredResources = resources.filter((r) => {
    if (!r || !r.title) return false;
    const titleStr = r.title || "";
    const descStr = r.description || "";
    return (
      titleStr.toLowerCase().includes(resourceSearchQuery.toLowerCase()) ||
      descStr.toLowerCase().includes(resourceSearchQuery.toLowerCase())
    );
  });

  const availableOrderMonths = useMemo(() => {
    const months = new Set<string>();
    for (const o of orders) {
      if (!o?.createdAt) continue;
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months.add(ym);
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [orders]);

  // Filtrado de pedidos
  const filteredOrders = orders.filter((o) => {
    if (!o || !o.customer) return false;
    const matchesStatus = orderStatusFilter === "todos" || o.status === orderStatusFilter;
    let matchesMonth = true;
    if (orderMonthFilter !== "todos") {
      const d = new Date(o.createdAt || "");
      const ym = !Number.isNaN(d.getTime())
        ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
        : "";
      matchesMonth = ym === orderMonthFilter;
    }
    const q = orderSearchQuery.toLowerCase();
    const matchesQuery =
      (o.id && o.id.toLowerCase().includes(q)) ||
      (o.customer.name && o.customer.name.toLowerCase().includes(q)) ||
      (o.customer.phone && o.customer.phone.toLowerCase().includes(q)) ||
      (o.customer.email && o.customer.email.toLowerCase().includes(q)) ||
      (o.customer.city && o.customer.city.toLowerCase().includes(q));
    return matchesStatus && matchesMonth && matchesQuery;
  });

  const totalOrdersAmount = orders.reduce((sum, o) => sum + o.finalTotal, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === "pendiente").length;

  const unifiedCustomers = useMemo(
    () => buildUnifiedCustomersList(customers, orders),
    [customers, orders]
  );

  const activeHistoryCustomer = useMemo(() => {
    if (!selectedCustomerForHistory) return null;
    return (
      unifiedCustomers.find((c) => c.id === selectedCustomerForHistory.id) ||
      selectedCustomerForHistory
    );
  }, [selectedCustomerForHistory, unifiedCustomers]);

  // Filtrado de clientes registrados
  const filteredCustomers = unifiedCustomers.filter((c) => {
    if (!c) return false;
    const q = customerSearchQuery.toLowerCase();
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.phone && c.phone.toLowerCase().includes(q)) ||
      (c.city && c.city.toLowerCase().includes(q)) ||
      (c.department && c.department.toLowerCase().includes(q)) ||
      (c.address && c.address.toLowerCase().includes(q))
    );
  });

  if (!adminUser) return null;

  const totalProducts = products.length;
  const inStockCount = products.filter((p) => p.inStock).length;
  const totalResources = resources.length;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      {/* Top Header Navbar */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 shadow-lg no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pink-600 rounded-xl flex items-center justify-center font-bold text-white shadow">
              K
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight flex items-center gap-2">
                Panel Administrador <span className="text-pink-400">Kamaluso</span>
              </h1>
              <p className="text-[11px] text-slate-400">San José, Uruguay • Insumos de Sublimación</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsLabelModalOpen(true)}
              className="text-xs font-extrabold text-white bg-pink-600 hover:bg-pink-700 px-3.5 py-1.5 rounded-lg shadow-sm transition flex items-center gap-1.5 hover:scale-[1.02] active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Etiqueta de Envío</span>
            </button>

            <a
              href="/"
              target="_blank"
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1 bg-slate-800 px-3 py-1.5 rounded-lg hover:bg-slate-700 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Ver Tienda
            </a>

            <div className="h-5 w-px bg-slate-700 hidden sm:block"></div>

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-white flex items-center justify-end gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {adminUser.name || adminUser.email}
                </p>
                <p className="text-[10px] text-slate-400">{adminUser.email}</p>
              </div>

              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                title="Cerrar Sesión"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs - Alto Contraste y Colores Vivos */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap gap-2.5 pt-3 pb-3 border-t border-slate-800">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center gap-2.5 shadow-sm active:scale-95 ${
              activeTab === "products"
                ? "bg-pink-600 text-white shadow-lg shadow-pink-600/30 border-2 border-pink-400 scale-[1.02]"
                : "bg-slate-800 text-white border-2 border-slate-700 hover:border-pink-500/80 hover:bg-slate-750"
            }`}
          >
            <Package className={`w-4 h-4 ${activeTab === "products" ? "text-white" : "text-pink-400"}`} />
            <span>Catálogo de Productos</span>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded-full font-black ${
                activeTab === "products"
                  ? "bg-white/20 text-white"
                  : "bg-slate-700 text-pink-300 border border-slate-600"
              }`}
            >
              {totalProducts}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("resources")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center gap-2.5 shadow-sm active:scale-95 ${
              activeTab === "resources"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30 border-2 border-purple-400 scale-[1.02]"
                : "bg-slate-800 text-white border-2 border-slate-700 hover:border-purple-500/80 hover:bg-slate-750"
            }`}
          >
            <FileText className={`w-4 h-4 ${activeTab === "resources" ? "text-white" : "text-purple-400"}`} />
            <span>Recursos y Plantillas</span>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded-full font-black ${
                activeTab === "resources"
                  ? "bg-white/20 text-white"
                  : "bg-slate-700 text-purple-300 border border-slate-600"
              }`}
            >
              {totalResources}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center gap-2.5 shadow-sm active:scale-95 ${
              activeTab === "orders"
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 border-2 border-emerald-400 scale-[1.02]"
                : "bg-slate-800 text-white border-2 border-slate-700 hover:border-emerald-500/80 hover:bg-slate-750"
            }`}
          >
            <ShoppingBag className={`w-4 h-4 ${activeTab === "orders" ? "text-white" : "text-emerald-400"}`} />
            <span>Pedidos / Ventas</span>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded-full font-black ${
                activeTab === "orders"
                  ? "bg-white/20 text-white"
                  : "bg-slate-700 text-emerald-300 border border-slate-600"
              }`}
            >
              {orders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("customers")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center gap-2.5 shadow-sm active:scale-95 ${
              activeTab === "customers"
                ? "bg-sky-600 text-white shadow-lg shadow-sky-600/30 border-2 border-sky-400 scale-[1.02]"
                : "bg-slate-800 text-white border-2 border-slate-700 hover:border-sky-500/80 hover:bg-slate-750"
            }`}
          >
            <Users className={`w-4 h-4 ${activeTab === "customers" ? "text-white" : "text-sky-400"}`} />
            <span>Clientes Registrados</span>
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded-full font-black ${
                activeTab === "customers"
                  ? "bg-white/20 text-white"
                  : "bg-slate-700 text-sky-300 border border-slate-600"
              }`}
            >
              {unifiedCustomers.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("notice")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center gap-2.5 shadow-sm active:scale-95 ${
              activeTab === "notice"
                ? "bg-rose-600 text-white shadow-lg shadow-rose-600/30 border-2 border-rose-400 scale-[1.02]"
                : "bg-slate-800 text-white border-2 border-slate-700 hover:border-rose-500/80 hover:bg-slate-750"
            }`}
          >
            <Megaphone className={`w-4 h-4 ${activeTab === "notice" ? "text-white" : "text-rose-400"}`} />
            <span>Aviso Web</span>
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-black uppercase ${
                noticeEnabled === true
                  ? activeTab === "notice"
                    ? "bg-emerald-400 text-slate-950"
                    : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : activeTab === "notice"
                  ? "bg-white/20 text-white"
                  : "bg-slate-700 text-slate-300 border border-slate-600"
              }`}
            >
              {noticeEnabled === null ? "..." : noticeEnabled ? "ON" : "OFF"}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("shipping")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center gap-2.5 shadow-sm active:scale-95 ${
              activeTab === "shipping"
                ? "bg-teal-600 text-white shadow-lg shadow-teal-600/30 border-2 border-teal-400 scale-[1.02]"
                : "bg-slate-800 text-white border-2 border-slate-700 hover:border-teal-500/80 hover:bg-slate-750"
            }`}
          >
            <Truck className={`w-4 h-4 ${activeTab === "shipping" ? "text-white" : "text-teal-400"}`} />
            <span>Envíos</span>
          </button>

          <button
            onClick={() => setActiveTab("newsletter")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center gap-2.5 shadow-sm active:scale-95 ${
              activeTab === "newsletter"
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border-2 border-indigo-400 scale-[1.02]"
                : "bg-slate-800 text-white border-2 border-slate-700 hover:border-indigo-500/80 hover:bg-slate-750"
            }`}
          >
            <Mail className={`w-4 h-4 ${activeTab === "newsletter" ? "text-white" : "text-indigo-400"}`} />
            <span>Correos</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 no-print">
        {/* Toast o Feedback global del panel */}
        {orderToastMessage && (
          <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 animate-fadeIn">
            <Sparkles className="w-4 h-4 text-emerald-200" />
            <span>{orderToastMessage}</span>
          </div>
        )}

        {/* Indicador discreto de Motor de Base de Datos & Migrador Supabase */}
        {dbStatus && (activeTab === "orders" || activeTab === "customers") && (
          <div className="bg-white/80 border border-slate-200 px-3.5 py-2 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-extrabold border ${
                  dbStatus.activeEngine === "supabase"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-700 border-slate-300"
                }`}
              >
                <Database className="w-3 h-3" />
                <span>
                  {dbStatus.activeEngine === "supabase"
                    ? "BD: Supabase PostgreSQL"
                    : "BD: Vercel Blob"}
                </span>
              </span>
              {dbStatus.supabaseConfigured && !dbStatus.tablesReady && (
                <span className="text-amber-700 font-semibold">
                  Supabase conectado, falta ejecutar <code>supabase/schema.sql</code> para activar tablas.
                </span>
              )}
              {dbStatus.activeEngine === "supabase" && (
                <span className="text-slate-500 font-medium">
                  ({dbStatus.supabaseOrdersCount} pedidos • {dbStatus.supabaseCustomersCount} clientes en PostgreSQL)
                </span>
              )}
            </div>

            {dbStatus.supabaseConfigured && dbStatus.tablesReady && (
              <button
                type="button"
                onClick={handleMigrateToSupabase}
                disabled={isMigratingDb}
                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-extrabold rounded-lg text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                {isMigratingDb ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Database className="w-3 h-3 text-emerald-400" />
                )}
                <span>
                  {isMigratingDb ? "Migrando..." : "Migrar Blob → Supabase"}
                </span>
              </button>
            )}
          </div>
        )}

        {/* TAB 1: PRODUCTOS */}
        {activeTab === "products" && (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Productos</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1">{totalProducts}</h3>
                </div>
                <div className="w-12 h-12 bg-pink-100 text-pink-600 rounded-2xl flex items-center justify-center">
                  <Package className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">En Stock</p>
                  <h3 className="text-2xl font-black text-emerald-600 mt-1">{inStockCount}</h3>
                </div>
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Categorías Activas</p>
                  <h3 className="text-2xl font-black text-slate-800 mt-1">{CATEGORIES.length - 1}</h3>
                </div>
                <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center">
                  <Layers className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Toolbar & Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por nombre o descripción..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="py-2 px-3 border border-slate-300 rounded-xl text-sm font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <select
                  value={productSortBy}
                  onChange={(e) => setProductSortBy(e.target.value as any)}
                  className="py-2 px-3 border border-slate-300 rounded-xl text-sm font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-500"
                >
                  <option value="recientes">⭐ Orden por defecto (Web)</option>
                  <option value="precio-asc">Menor precio ($ → $$$)</option>
                  <option value="precio-desc">Mayor precio ($$$ → $)</option>
                  <option value="nombre">Nombre (A → Z)</option>
                </select>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => setIsVisualReorderOpen(true)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 transition hover:scale-[1.02] text-xs sm:text-sm cursor-pointer"
                  title="Abrir organizador visual en cuadrícula de fotos para arrastrar y soltar libremente"
                >
                  <Layers className="w-4 h-4 text-pink-400" />
                  <span>Organizador Visual (Drag & Drop)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProductToEdit(null);
                    setIsProductModalOpen(true);
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-semibold rounded-xl shadow-md flex items-center justify-center gap-2 transition hover:scale-[1.02] text-xs sm:text-sm cursor-pointer"
                >
                  <Plus className="w-5 h-5" /> Nuevo Producto
                </button>
              </div>
            </div>

            {/* Table of Products */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {isLoadingProducts ? (
                <div className="p-12 text-center text-slate-400 text-sm">Cargando productos...</div>
              ) : sortedFilteredProducts.length === 0 ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <Package className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="font-semibold text-base">No se encontraron productos</p>
                  <p className="text-xs text-slate-400">Intenta con otro término de búsqueda o categoría.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-700">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-4 w-32 text-center">Orden Web</th>
                        <th className="px-6 py-4">Producto</th>
                        <th className="px-6 py-4">Categoría</th>
                        <th className="px-6 py-4">Precio</th>
                        <th className="px-6 py-4">Estado Stock</th>
                        <th className="px-6 py-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedFilteredProducts.map((product) => {
                        const coverImage = product.images?.[0] || "/agenda_fondo_kamaluso.jpg";
                        const globalIndex = products.findIndex((p) => p.id === product.id);
                        const isFirst = globalIndex === 0;
                        const isLast = globalIndex === products.length - 1;
                        const isCustomOrderActive = productSortBy === "recientes" && selectedCategory === "todos" && !searchQuery.trim();
                        const isBeingDragged = draggedProductId === product.id;
                        const isDropTarget = dragOverProductId === product.id && draggedProductId !== product.id;

                        return (
                          <tr
                            key={product.id}
                            draggable={isCustomOrderActive}
                            onDragStart={(e) => handleDragStart(e, product.id)}
                            onDragOver={(e) => handleDragOver(e, product.id)}
                            onDragEnd={handleDragEnd}
                            onDrop={(e) => handleDrop(e, product.id)}
                            className={`transition-all duration-150 ${
                              isBeingDragged
                                ? "opacity-25 bg-slate-100 scale-[0.99] border-dashed border-2 border-pink-400"
                                : isDropTarget
                                ? "bg-pink-50 ring-2 ring-pink-500 scale-[1.01] shadow-md"
                                : "hover:bg-slate-50/80"
                            }`}
                          >
                            <td className="px-4 py-4 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <div
                                  className={`p-1.5 cursor-grab active:cursor-grabbing text-slate-400 hover:text-pink-600 bg-slate-100 hover:bg-pink-50 rounded-lg transition ${
                                    !isCustomOrderActive ? "opacity-20 cursor-not-allowed" : ""
                                  }`}
                                  title={isCustomOrderActive ? "Arrastra para reordenar la posición en la web" : "Selecciona 'Orden por defecto' y sin filtros para arrastrar"}
                                >
                                  <GripVertical className="w-4 h-4" />
                                </div>

                                <button
                                  type="button"
                                  disabled={isSavingOrder || !isCustomOrderActive || isFirst}
                                  onClick={() => handleMoveProduct(product.id, "up")}
                                  className="p-1 rounded-md text-slate-400 hover:text-pink-600 hover:bg-pink-50 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition"
                                  title="Subir posición en la web"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>

                                <div className="relative" title="Escribe un número y presiona Enter para mover a esa posición">
                                  <input
                                    type="number"
                                    min={1}
                                    max={products.length}
                                    defaultValue={globalIndex + 1}
                                    key={`table-pos-${product.id}-${globalIndex}`}
                                    disabled={isSavingOrder}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        const val = parseInt((e.target as HTMLInputElement).value, 10);
                                        if (!isNaN(val) && val >= 1 && val <= products.length) {
                                          handleDirectMove(product.id, val);
                                        }
                                        (e.target as HTMLInputElement).blur();
                                      }
                                    }}
                                    onBlur={(e) => {
                                      const val = parseInt(e.target.value, 10);
                                      if (!isNaN(val) && val >= 1 && val <= products.length && val !== globalIndex + 1) {
                                        handleDirectMove(product.id, val);
                                      }
                                    }}
                                    className="text-xs font-black text-slate-800 w-11 text-center bg-slate-100 hover:bg-slate-200 focus:bg-pink-100 focus:text-pink-700 focus:ring-1 focus:ring-pink-500 py-0.5 rounded outline-none transition cursor-text shadow-xs"
                                  />
                                </div>

                                <button
                                  type="button"
                                  disabled={isSavingOrder || !isCustomOrderActive || isLast}
                                  onClick={() => handleMoveProduct(product.id, "down")}
                                  className="p-1 rounded-md text-slate-400 hover:text-pink-600 hover:bg-pink-50 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition"
                                  title="Bajar posición en la web"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0">
                                  <Image
                                    src={coverImage}
                                    alt={product.name}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                  />
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900">{product.name}</p>
                                  {product.badge && (
                                    <span className="inline-block mt-0.5 px-2 py-0.5 bg-pink-100 text-pink-700 text-[10px] font-bold rounded">
                                      {product.badge}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              <span className="capitalize text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                                {product.category}
                              </span>
                            </td>

                            <td className="px-6 py-4 font-bold text-slate-900">
                              UYU ${product.price}
                              {product.comparativePrice && (
                                <span className="block text-xs font-normal text-slate-400 line-through">
                                  ${product.comparativePrice}
                                </span>
                              )}
                            </td>

                            <td className="px-6 py-4">
                              <button
                                onClick={() => handleToggleStock(product)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition ${
                                  product.inStock
                                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                    : "bg-red-100 text-red-800 hover:bg-red-200"
                                }`}
                              >
                                {product.inStock ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" /> En Stock
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-3.5 h-3.5" /> Agotado
                                  </>
                                )}
                              </button>
                            </td>

                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => {
                                    setProductToEdit(product);
                                    setIsProductModalOpen(true);
                                  }}
                                  className="p-2 text-slate-600 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition"
                                  title="Editar producto"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteProduct(product.id, product.name)}
                                  className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                  title="Eliminar producto"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 2: RECURSOS Y PLANTILLAS */}
        {activeTab === "resources" && (
          <>
            {/* Toolbar & Actions */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar plantillas o guías..."
                  value={resourceSearchQuery}
                  onChange={(e) => setResourceSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <button
                onClick={() => {
                  setResourceToEdit(null);
                  setIsResourceModalOpen(true);
                }}
                className="w-full md:w-auto px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-semibold rounded-xl shadow-md flex items-center justify-center gap-2 transition hover:scale-[1.02]"
              >
                <Plus className="w-5 h-5" /> Nueva Plantilla / Recurso
              </button>
            </div>

            {/* Table of Resources */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {isLoadingResources ? (
                <div className="p-12 text-center text-slate-400 text-sm">Cargando recursos...</div>
              ) : filteredResources.length === 0 ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="font-semibold text-base">No hay plantillas o recursos registrados</p>
                  <p className="text-xs text-slate-400">Agrega nuevas guías o plantillas descargables.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-700">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Recurso / Plantilla</th>
                        <th className="px-6 py-4">Formato</th>
                        <th className="px-6 py-4">Tamaño</th>
                        <th className="px-6 py-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredResources.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4">
                            <div className="flex items-start gap-3">
                              <div className="p-2.5 bg-pink-50 text-pink-600 rounded-lg flex-shrink-0 mt-0.5">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{item.title}</p>
                                <p className="text-xs text-slate-500 line-clamp-1">{item.description}</p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                              {item.format}
                            </span>
                          </td>

                          <td className="px-6 py-4 font-medium text-slate-600 text-xs">
                            {item.fileSize}
                          </td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {item.downloadUrl && item.downloadUrl !== "#" && (
                                <a
                                  href={item.downloadUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  download
                                  className="p-2 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                  title="Descargar o Ver"
                                >
                                  <Download className="w-4 h-4" />
                                </a>
                              )}
                              <button
                                onClick={() => {
                                  setResourceToEdit(item);
                                  setIsResourceModalOpen(true);
                                }}
                                className="p-2 text-slate-600 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition"
                                title="Editar recurso"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteResource(item.id, item.title)}
                                className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Eliminar recurso"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 3: PEDIDOS / VENTAS */}
        {activeTab === "orders" && (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Pedidos</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1">{orders.length}</h3>
                </div>
                <div className="w-12 h-12 bg-pink-100 text-pink-600 rounded-2xl flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Monto Total Pedidos</p>
                  <h3 className="text-2xl font-black text-emerald-600 mt-1">
                    ${totalOrdersAmount.toLocaleString("es-UY")}{" "}
                    <span className="text-xs text-slate-500 font-normal">UYU</span>
                  </h3>
                </div>
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pendientes de Pago</p>
                  <h3 className="text-2xl font-black text-amber-600 mt-1">{pendingOrdersCount}</h3>
                </div>
                <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center">
                  <Clock className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Toolbar & Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 w-full flex-1">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por cliente, teléfono, email, ID o ciudad..."
                    value={orderSearchQuery}
                    onChange={(e) => setOrderSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>

                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="py-2 px-3 border border-slate-300 rounded-xl text-sm font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-500"
                >
                  <option value="todos">Todos los estados</option>
                  <option value="pendiente">⏳ Pendiente de Pago</option>
                  <option value="pago_confirmado">💳 Pago Confirmado</option>
                  <option value="en_preparacion">📦 En Preparación</option>
                  <option value="despachado">🚚 Despachado</option>
                  <option value="cancelado">❌ Cancelado</option>
                </select>

                <select
                  value={orderMonthFilter}
                  onChange={(e) => setOrderMonthFilter(e.target.value)}
                  className="py-2 px-3 border border-slate-300 rounded-xl text-sm font-medium bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-500"
                >
                  <option value="todos">Todos los meses</option>
                  {availableOrderMonths.map((ym) => {
                    const [year, month] = ym.split("-");
                    const label = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(
                      "es-UY",
                      { month: "long", year: "numeric" }
                    );
                    return (
                      <option key={ym} value={ym}>
                        {label.charAt(0).toUpperCase() + label.slice(1)}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto flex-wrap">
                <button
                  type="button"
                  onClick={() =>
                    exportOrdersToCsv(
                      filteredOrders,
                      orderMonthFilter !== "todos" ? orderMonthFilter : undefined
                    )
                  }
                  disabled={filteredOrders.length === 0}
                  className="w-full sm:w-auto py-2.5 px-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition shadow-xs whitespace-nowrap active:scale-95 cursor-pointer"
                  title="Exportar pedidos filtrados a Excel (.csv UTF-8)"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar Excel (.csv)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOrderToEdit(null);
                    setIsManualOrderModalOpen(true);
                  }}
                  className="w-full sm:w-auto py-2.5 px-4 bg-pink-600 hover:bg-pink-700 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition shadow-md shadow-pink-600/20 whitespace-nowrap active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ingresar Pedido Manual</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderForLabel(null);
                    setIsLabelModalOpen(true);
                  }}
                  className="w-full sm:w-auto py-2.5 px-4 bg-slate-900 hover:bg-pink-600 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition shadow-sm whitespace-nowrap active:scale-95"
                >
                  <Printer className="w-4 h-4 text-pink-400" />
                  <span>Nueva Etiqueta Manual</span>
                </button>
              </div>
            </div>

            {/* Tabla de Pedidos */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {isLoadingOrders ? (
                <div className="p-12 text-center text-slate-400 text-sm">Cargando historial de pedidos...</div>
              ) : filteredOrders.length === 0 ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="font-semibold text-base">No hay pedidos registrados</p>
                  <p className="text-xs text-slate-400">Los pedidos realizados en la tienda aparecerán automáticamente aquí.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-500">
                        <th className="py-3.5 px-4">Pedido / Fecha</th>
                        <th className="py-3.5 px-4">Comprador</th>
                        <th className="py-3.5 px-4">Productos / Total</th>
                        <th className="py-3.5 px-4">Pago / Envío</th>
                        <th className="py-3.5 px-4 text-center">Estado</th>
                        <th className="py-3.5 px-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-medium">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold text-slate-900 block">{order.id}</span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(order.createdAt).toLocaleDateString("es-UY", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900">{order.customer.name}</p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1">
                              <span>📱 {order.customer.phone}</span>
                            </p>
                            <p className="text-[10px] text-slate-400">📍 {order.customer.city}, {order.customer.department}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900">
                              {order.items.reduce((sum, item) => sum + item.quantity, 0)} ítems
                            </p>
                            <p className="font-black text-pink-600 text-sm">
                              ${order.finalTotal.toLocaleString("es-UY")} UYU
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="text-slate-800 font-semibold">{order.paymentMethodName}</p>
                            <p className="text-[10px] text-slate-400">🚚 {order.shippingMethodName}</p>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <select
                              value={order.status}
                              onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-pink-500"
                            >
                              <option value="pendiente">⏳ Pendiente</option>
                              <option value="pago_confirmado">💳 Pago Confirmado</option>
                              <option value="en_preparacion">📦 En Preparación</option>
                              <option value="despachado">🚚 Despachado</option>
                              <option value="cancelado">❌ Cancelado</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <button
                                onClick={() => {
                                  setSelectedOrderForSummary(order);
                                  setIsSummaryModalOpen(true);
                                }}
                                className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 border border-blue-300 rounded-lg font-black text-[11px] flex items-center gap-1.5 transition shadow-xs active:scale-95"
                                title="Imprimir Nota de Pedido para Taller en hoja A4"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Nota A4</span>
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedOrderForLabel(order);
                                  setIsLabelModalOpen(true);
                                }}
                                className="px-2.5 py-1.5 bg-pink-50 hover:bg-pink-600 hover:text-white text-pink-700 border border-pink-300 rounded-lg font-black text-[11px] flex items-center gap-1.5 transition shadow-xs active:scale-95"
                                title="Generar e imprimir Etiqueta de Envío en formato 10x15cm"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Etiqueta 10x15</span>
                              </button>
                              <a
                                href={getKamalusoTrackingUrl(order.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 border border-emerald-300 rounded-lg font-black text-[11px] flex items-center gap-1.5 transition shadow-xs active:scale-95"
                                title="Abrir seguimiento público del pedido"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Seguimiento</span>
                              </a>
                              <button
                                onClick={() => setSelectedOrderModal(order)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                                title="Ver detalle completo del pedido"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setOrderToEdit(order);
                                  setIsManualOrderModalOpen(true);
                                }}
                                className="p-1.5 text-slate-500 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition"
                                title="Editar pedido"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteOrder(order.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Eliminar pedido"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 4: CLIENTES REGISTRADOS */}
        {activeTab === "customers" && (
          <>
            {/* Stat Cards Clientes */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Clientes</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1">{unifiedCustomers.length}</h3>
                </div>
                <div className="w-12 h-12 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center">
                  <Users className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Con Email</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1">
                    {unifiedCustomers.filter((c) => c.email && c.email.trim()).length}
                  </h3>
                </div>
                <div className="w-12 h-12 bg-pink-100 text-pink-600 rounded-2xl flex items-center justify-center">
                  <Mail className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recurrentes (2+)</p>
                  <h3 className="text-2xl font-black text-slate-900 mt-1">
                    {unifiedCustomers.filter((c) => (c.totalOrders || 0) > 1).length}
                  </h3>
                </div>
                <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Facturado</p>
                  <h3 className="text-2xl font-black text-emerald-600 mt-1">
                    ${unifiedCustomers.reduce((sum, c) => sum + (c.totalSpent || 0), 0).toLocaleString("es-UY")} UYU
                  </h3>
                </div>
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Barra de Búsqueda de Clientes */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 w-full">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar cliente por nombre, email, teléfono, ciudad o departamento..."
                  value={customerSearchQuery}
                  onChange={(e) => setCustomerSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm font-medium"
                />
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                <button
                  type="button"
                  onClick={() => exportCustomersToCsv(filteredCustomers)}
                  disabled={filteredCustomers.length === 0}
                  className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
                  title="Exportar clientes filtrados a Excel (.csv UTF-8)"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar Excel (.csv)</span>
                </button>
                <button
                  onClick={() => {
                    setCustomerToEdit(null);
                    setIsCustomerModalOpen(true);
                  }}
                  className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5 transition shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nuevo Cliente</span>
                </button>
                <button
                  onClick={loadCustomersData}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-xl text-xs flex items-center gap-2 transition"
                  title="Actualizar listado de clientes"
                >
                  <span>Actualizar Clientes</span>
                </button>
              </div>
            </div>

            {/* Tabla de Clientes */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {isLoadingCustomers ? (
                <div className="p-12 text-center text-slate-400 text-sm font-bold animate-pulse">
                  Cargando base de clientes registrados...
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <Users className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="font-bold text-base">No se encontraron clientes registrados</p>
                  <p className="text-xs text-slate-400">Los clientes se registrarán automáticamente al realizar pedidos o ingresar su email.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider">
                        <th className="py-3.5 px-4">Cliente / Empresa</th>
                        <th className="py-3.5 px-4">Contacto (WhatsApp & Email)</th>
                        <th className="py-3.5 px-4">Ubicación Habitual</th>
                        <th className="py-3.5 px-4 text-center">Compras</th>
                        <th className="py-3.5 px-4 text-right">Total Invertido</th>
                        <th className="py-3.5 px-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCustomers.map((cust) => {
                        const cleanPhone = (cust.phone || "").replace(/[^0-9]/g, "").replace(/^0/, "");
                        const waUrl = cleanPhone ? `https://wa.me/598${cleanPhone}` : null;
                        const isFrequent = (cust.totalOrders || 0) > 1;

                        return (
                          <tr key={cust.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedCustomerForHistory(cust)}
                                  className="w-8 h-8 rounded-full bg-sky-100 hover:bg-sky-200 text-sky-700 font-black flex items-center justify-center flex-shrink-0 text-xs transition cursor-pointer"
                                  title="Ver historial y notas privadas"
                                >
                                  {cust.name ? cust.name.charAt(0).toUpperCase() : "C"}
                                </button>
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCustomerForHistory(cust)}
                                    className="font-extrabold text-slate-900 hover:text-sky-700 text-sm flex items-center gap-1.5 flex-wrap text-left transition cursor-pointer"
                                    title="Abrir historial y notas privadas de este cliente"
                                  >
                                    <span className="hover:underline">{cust.name || "Cliente Sin Nombre"}</span>
                                    {isFrequent && (
                                      <span className="text-[9px] bg-purple-100 text-purple-700 font-extrabold px-1.5 py-0.5 rounded-full border border-purple-200">
                                        Frecuente
                                      </span>
                                    )}
                                    {cust.internalNotes?.trim() && (
                                      <span
                                        className="inline-flex items-center gap-0.5 text-[9px] bg-amber-100 text-amber-800 font-extrabold px-1.5 py-0.5 rounded-full border border-amber-300"
                                        title={cust.internalNotes}
                                      >
                                        <Lock className="w-2.5 h-2.5" />
                                        Nota
                                      </span>
                                    )}
                                  </button>
                                  <span className="text-[10px] text-slate-400 font-mono">{cust.id}</span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="space-y-0.5">
                                {cust.phone ? (
                                  waUrl ? (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 hover:underline"
                                    >
                                      <span>💬 {cust.phone}</span>
                                    </a>
                                  ) : (
                                    <span className="font-medium text-slate-700">{cust.phone}</span>
                                  )
                                ) : (
                                  <span className="text-slate-400 text-[11px]">Sin teléfono</span>
                                )}

                                {cust.email ? (
                                  <a
                                    href={`mailto:${cust.email}`}
                                    className="text-[11px] text-slate-500 hover:text-sky-600 block hover:underline truncate max-w-xs"
                                  >
                                    ✉️ {cust.email}
                                  </a>
                                ) : (
                                  <span className="text-slate-400 text-[10px] block">Sin email</span>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="space-y-0.5">
                                <p className="font-bold text-slate-800 flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-slate-400" />
                                  <span>{cust.city || "Ciudad no especificada"}, {cust.department || "Uruguay"}</span>
                                </p>
                                {cust.address && (
                                  <p className="text-[11px] text-slate-500 truncate max-w-xs">{cust.address}</p>
                                )}
                                {(cust.shippingMethodName || cust.deliveryType) && (
                                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 mt-0.5">
                                    {cust.shippingMethodName || cust.deliveryType}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full font-black text-xs">
                                {cust.totalOrders || 1} {cust.totalOrders === 1 ? "pedido" : "pedidos"}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <p className="font-black text-slate-900 text-sm">
                                ${(cust.totalSpent || 0).toLocaleString("es-UY")}
                              </p>
                              <span className="text-[10px] text-slate-400">UYU</span>
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOrderToEdit(null);
                                    setSelectedCustomerForOrder(cust);
                                    setIsManualOrderModalOpen(true);
                                  }}
                                  className="px-2.5 py-1.5 bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-300 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 transition"
                                  title="Crear nuevo pedido para este cliente"
                                >
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                  <span>Nuevo Pedido</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedOrderForLabel(null);
                                    setSelectedCustomerForLabel(cust);
                                    setIsLabelModalOpen(true);
                                  }}
                                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 transition"
                                  title="Generar etiqueta de envío para este cliente"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Etiqueta</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedCustomerForHistory(cust)}
                                  className="p-2 text-slate-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition"
                                  title="Ver historial de compras y notas privadas"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCustomerToEdit(cust);
                                    setIsCustomerModalOpen(true);
                                  }}
                                  className="p-2 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition"
                                  title="Editar ficha del cliente"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                    title="Escribir por WhatsApp a este cliente"
                                  >
                                    <Phone className="w-4 h-4" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  disabled={cust.id.startsWith("ORD-CUST-")}
                                  onClick={() => handleDeleteCustomer(cust.id, cust.name)}
                                  className={`p-2 rounded-lg transition ${
                                    cust.id.startsWith("ORD-CUST-")
                                      ? "text-slate-300 cursor-not-allowed"
                                      : "text-slate-400 hover:text-red-600 hover:bg-red-50"
                                  }`}
                                  title={
                                    cust.id.startsWith("ORD-CUST-")
                                      ? "Cliente del historial de pedidos (edítalo para crear ficha independiente)"
                                      : "Eliminar cliente de la base"
                                  }
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 5: AVISO WEB DE ALTA DEMANDA */}
        {activeTab === "notice" && (
          <SiteNoticePanel
            onStatusChange={(enabled) => setNoticeEnabled(enabled)}
            onSavedToast={(msg) => {
              setOrderToastMessage(msg);
              setTimeout(() => setOrderToastMessage(null), 3500);
            }}
          />
        )}

        {/* TAB 6: CONFIGURACIÓN DE ENVÍOS (CORREO URUGUAYO) */}
        {activeTab === "shipping" && (
          <ShippingConfigPanel
            onConfigChange={(cfg) => setAdminShippingConfig(cfg)}
            onSavedToast={(msg) => {
              setOrderToastMessage(msg);
              setTimeout(() => setOrderToastMessage(null), 3500);
            }}
          />
        )}

        {/* TAB 7: CORREOS / NOVEDADES CON RESEND */}
        {activeTab === "newsletter" && (
          <NewsletterPanel
            shippingConfig={adminShippingConfig}
            onSavedToast={(msg) => {
              setOrderToastMessage(msg);
              setTimeout(() => setOrderToastMessage(null), 3500);
            }}
          />
        )}
      </main>

      {/* Modal Productos */}
      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        productToEdit={productToEdit}
        onSaved={loadData}
      />

      {/* Modal Recursos */}
      <ResourceModal
        isOpen={isResourceModalOpen}
        onClose={() => setIsResourceModalOpen(false)}
        resourceToEdit={resourceToEdit}
        onSaved={loadResourcesData}
      />

      {/* Modal Detalle de Pedido */}
      {selectedOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <span>Pedido {selectedOrderModal.id}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {new Date(selectedOrderModal.createdAt).toLocaleString("es-UY")}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrderModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-800">
              {/* Datos del Comprador */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-extrabold uppercase text-slate-600 tracking-wider flex items-center gap-1.5">
                  <span>👤 Datos del Comprador</span>
                </h4>
                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <p><strong>Nombre/Empresa:</strong> {selectedOrderModal.customer.name}</p>
                  <p>
                    <strong>WhatsApp:</strong>{" "}
                    <a
                      href={`https://wa.me/598${selectedOrderModal.customer.phone.replace(/[^0-9]/g, "").replace(/^0/, "")}?text=${encodeURIComponent(
                        `Hola ${selectedOrderModal.customer.name}, te contactamos de Kamaluso Sublimación sobre tu pedido #${selectedOrderModal.id}. Podés seguir el estado acá: ${getKamalusoTrackingUrl(selectedOrderModal.id)}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 font-bold hover:underline"
                    >
                      {selectedOrderModal.customer.phone} 💬
                    </a>
                  </p>
                  <p><strong>Email:</strong> {selectedOrderModal.customer.email || "No especificado"}</p>
                  <p><strong>Ubicación:</strong> {selectedOrderModal.customer.city}, {selectedOrderModal.customer.department}</p>
                  <p className="col-span-2"><strong>Dirección:</strong> {selectedOrderModal.customer.address}</p>
                </div>
              </div>

              {/* Detalle Comercial */}
              <div className="grid grid-cols-2 gap-3 bg-pink-50/60 p-3.5 rounded-xl border border-pink-200/80">
                <div>
                  <p className="text-pink-900 font-bold">Medio de Pago:</p>
                  <p className="text-slate-800">{selectedOrderModal.paymentMethodName}</p>
                </div>
                <div>
                  <p className="text-pink-900 font-bold">Forma de Envío:</p>
                  <p className="text-slate-800">{selectedOrderModal.shippingMethodName}</p>
                </div>
              </div>

              {/* Tabla Productos */}
              <div className="space-y-2">
                <h4 className="font-extrabold uppercase text-slate-600 tracking-wider">Productos Solicitados</h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                        <th className="p-2">Producto</th>
                        <th className="p-2 text-center">Cant.</th>
                        <th className="p-2 text-right">Precio Unit.</th>
                        <th className="p-2 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedOrderModal.items.map((item, idx) => {
                        const optEntries = item.selectedOptions
                          ? Object.entries(item.selectedOptions).filter(([, v]) => Boolean(v))
                          : [];
                        return (
                        <tr key={idx}>
                          <td className="p-2 font-bold">
                            <div>{item.product.name}</div>
                            {optEntries.length > 0 && (
                              <div className="text-[11px] font-semibold text-pink-700 mt-0.5">
                                {optEntries.map(([k, v]) => `${k}: ${v}`).join(" · ")}
                              </div>
                            )}
                          </td>
                          <td className="p-2 text-center font-bold">{item.quantity}</td>
                          <td className="p-2 text-right">${item.product.price.toLocaleString("es-UY")} UYU</td>
                          <td className="p-2 text-right font-black">
                            ${(item.product.price * item.quantity).toLocaleString("es-UY")} UYU
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {/* Desglose de Importes y Total */}
                {(() => {
                  const modalShippingCost = getOrderShippingCost(selectedOrderModal);
                  const modalItemsSubtotal =
                    selectedOrderModal.totalPrice ||
                    selectedOrderModal.items.reduce(
                      (acc, i) => acc + i.product.price * i.quantity,
                      0
                    );
                  const modalDiscountAmount = Math.max(
                    0,
                    Number(selectedOrderModal.discountAmount || 0)
                  );
                  const modalPaymentSurcharge = Math.max(
                    0,
                    Number(
                      (
                        selectedOrderModal.finalTotal -
                        Math.max(0, modalItemsSubtotal - modalDiscountAmount) -
                        modalShippingCost
                      ).toFixed(2)
                    )
                  );
                  const modalShipLower = (
                    selectedOrderModal.shippingMethodName || ""
                  ).toLowerCase();

                  return (
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 max-w-md ml-auto space-y-1.5 text-xs mt-3">
                      <div className="flex justify-between text-slate-600 font-semibold">
                        <span>Subtotal Insumos:</span>
                        <span className="font-mono font-bold">
                          ${modalItemsSubtotal.toLocaleString("es-UY")} UYU
                        </span>
                      </div>
                      {modalDiscountAmount > 0 && (
                        <div className="flex justify-between text-emerald-700 font-bold">
                          <span>
                            Descuento
                            {selectedOrderModal.discountType === "percent" &&
                            selectedOrderModal.discountValue
                              ? ` (${selectedOrderModal.discountValue}%)`
                              : ""}
                            {selectedOrderModal.discountReason
                              ? ` • ${selectedOrderModal.discountReason}`
                              : ""}
                            :
                          </span>
                          <span className="font-mono font-bold">
                            -${modalDiscountAmount.toLocaleString("es-UY")} UYU
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600 font-semibold">
                        <span>
                          Costo de Envío (
                          {selectedOrderModal.shippingMethodName || "Envío"}):
                        </span>
                        <span className="font-mono font-bold">
                          {modalShippingCost > 0
                            ? `+$${modalShippingCost.toLocaleString("es-UY")} UYU (Incluido en el pedido)`
                            : modalShipLower.includes("local")
                            ? "$0 UYU (Retiro en taller)"
                            : "$0 en web (A cargo del comprador en destino)"}
                        </span>
                      </div>
                      {modalPaymentSurcharge > 0 && (
                        <div className="flex justify-between text-pink-600 font-semibold">
                          <span>Recargo Mercado Pago (+10%):</span>
                          <span className="font-mono font-bold">
                            +${modalPaymentSurcharge.toLocaleString("es-UY")} UYU
                          </span>
                        </div>
                      )}
                      <div className="border-t border-slate-300 pt-2 flex justify-between items-center text-slate-900">
                        <span className="font-black uppercase text-xs">
                          Total del Pedido:
                        </span>
                        <span className="text-xl font-black text-pink-600 font-mono">
                          ${selectedOrderModal.finalTotal.toLocaleString("es-UY")}{" "}
                          UYU
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Botones Imprimir (Resumen A4 & Etiqueta 10x15) y Selector Estado */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrderForSummary(selectedOrderModal);
                      setIsSummaryModalOpen(true);
                    }}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md flex items-center gap-2 transition active:scale-95 text-xs"
                    title="Imprimir hoja de taller / Packing slip en hoja A4"
                  >
                    <FileText className="w-4 h-4 text-blue-200" />
                    <span>Imprimir Nota de Pedido (A4)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrderForLabel(selectedOrderModal);
                      setIsLabelModalOpen(true);
                    }}
                    className="px-4 py-2.5 bg-pink-600 hover:bg-pink-700 text-white font-black rounded-xl shadow-md shadow-pink-600/20 flex items-center gap-2 transition active:scale-95 text-xs"
                    title="Generar e imprimir Etiqueta de Envío en formato 10x15cm"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir Etiqueta 10x15</span>
                  </button>

                  <a
                    href={getKamalusoTrackingUrl(selectedOrderModal.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-sm flex items-center gap-1.5 transition active:scale-95 text-xs"
                    title="Abrir página pública de seguimiento de este pedido"
                  >
                    <Truck className="w-3.5 h-3.5 text-emerald-100" />
                    <span>Ver seguimiento</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setOrderToEdit(selectedOrderModal);
                      setIsManualOrderModalOpen(true);
                    }}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-xl shadow-sm flex items-center gap-1.5 transition active:scale-95 text-xs"
                    title="Editar datos, productos o monto de este pedido"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-pink-400" />
                    <span>Editar</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-700">Estado:</span>
                  <select
                    value={selectedOrderModal.status}
                    onChange={(e) => handleStatusChange(selectedOrderModal.id, e.target.value as OrderStatus)}
                    className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="pendiente">⏳ Pendiente de Pago</option>
                    <option value="pago_confirmado">💳 Pago Confirmado</option>
                    <option value="en_preparacion">📦 En Preparación</option>
                    <option value="despachado">🚚 Despachado</option>
                    <option value="cancelado">❌ Cancelado</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Etiqueta de Envío (Editable & Imprimible 10x15cm) */}
      <ShippingLabelModal
        isOpen={isLabelModalOpen}
        onClose={() => {
          setIsLabelModalOpen(false);
          setSelectedOrderForLabel(null);
          setSelectedCustomerForLabel(null);
        }}
        order={selectedOrderForLabel}
        customers={unifiedCustomers}
        initialCustomer={selectedCustomerForLabel}
        onCustomerUpdated={() => loadCustomersData()}
      />

      {/* Modal de Resumen de Pedido A4 (Taller / Packing Slip) */}
      <OrderSummaryModal
        isOpen={isSummaryModalOpen}
        onClose={() => {
          setIsSummaryModalOpen(false);
          setSelectedOrderForSummary(null);
        }}
        order={selectedOrderForSummary}
      />

      {/* Modal de Reordenamiento Visual (Drag & Drop) */}
      <VisualReorderModal
        isOpen={isVisualReorderOpen}
        onClose={() => setIsVisualReorderOpen(false)}
        products={products}
        onOrderSaved={(newProducts) => {
          setProducts(newProducts);
          setOrderToastMessage("✨ Orden del catálogo guardado y actualizado en la web");
          setTimeout(() => setOrderToastMessage(null), 3500);
        }}
      />

      {/* Modal para Ingresar o Editar Pedido Manual (Mostrador / WhatsApp / Externo) */}
      <ManualOrderModal
        isOpen={isManualOrderModalOpen}
        onClose={() => {
          setIsManualOrderModalOpen(false);
          setOrderToEdit(null);
          setSelectedCustomerForOrder(null);
        }}
        products={products}
        orderToEdit={orderToEdit}
        customers={unifiedCustomers}
        orders={orders}
        initialCustomer={selectedCustomerForOrder}
        onOrderCreated={(savedOrder, nextAction) => {
          setOrders((prev) => {
            const exists = prev.some((o) => o.id === savedOrder.id);
            if (exists) {
              return prev.map((o) => (o.id === savedOrder.id ? savedOrder : o));
            }
            return [savedOrder, ...prev];
          });
          if (selectedOrderModal?.id === savedOrder.id) {
            setSelectedOrderModal(savedOrder);
          }
          loadOrdersData();
          loadCustomersData();

          if (nextAction === "summary") {
            setSelectedOrderForSummary(savedOrder);
            setIsSummaryModalOpen(true);
          } else if (nextAction === "label") {
            setSelectedCustomerForLabel(null);
            setSelectedOrderForLabel(savedOrder);
            setIsLabelModalOpen(true);
          }
        }}
      />

      {/* Modal de Historial y Notas Privadas del Cliente (Mini-CRM) */}
      <CustomerHistoryModal
        isOpen={Boolean(activeHistoryCustomer)}
        onClose={() => setSelectedCustomerForHistory(null)}
        customer={activeHistoryCustomer}
        orders={orders}
        onNewOrder={(cust) => {
          setOrderToEdit(null);
          setSelectedCustomerForOrder(cust);
          setIsManualOrderModalOpen(true);
        }}
        onPrintLabel={(cust) => {
          setSelectedOrderForLabel(null);
          setSelectedCustomerForLabel(cust);
          setIsLabelModalOpen(true);
        }}
        onEditCustomer={(cust) => {
          setCustomerToEdit(cust);
          setIsCustomerModalOpen(true);
        }}
        onViewOrder={(order) => setSelectedOrderModal(order)}
        onEditOrder={(order) => {
          setSelectedCustomerForOrder(null);
          setOrderToEdit(order);
          setIsManualOrderModalOpen(true);
        }}
        onPrintOrderSummary={(order) => {
          setSelectedOrderForSummary(order);
          setIsSummaryModalOpen(true);
        }}
        onPrintOrderLabel={(order) => {
          setSelectedCustomerForLabel(null);
          setSelectedOrderForLabel(order);
          setIsLabelModalOpen(true);
        }}
        onCustomerUpdated={(saved) => {
          setSelectedCustomerForHistory(saved);
          loadCustomersData();
        }}
      />

      {/* Modal de Creación / Edición de Ficha de Cliente */}
      <CustomerModal
        isOpen={isCustomerModalOpen}
        onClose={() => {
          setIsCustomerModalOpen(false);
          setCustomerToEdit(null);
        }}
        customerToEdit={customerToEdit}
        onSaved={(saved) => {
          if (selectedCustomerForHistory) {
            setSelectedCustomerForHistory(saved);
          }
          loadCustomersData();
          setOrderToastMessage("✨ Ficha de cliente guardada");
          setTimeout(() => setOrderToastMessage(null), 3500);
        }}
      />
    </div>
  );
}
