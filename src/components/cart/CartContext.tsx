"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { Product, CartItem, getCartItemKey } from "@/types";

interface CartContextType {
  cart: CartItem[];
  addToCart: (
    product: Product,
    quantity?: number,
    openDrawer?: boolean,
    selectedOptions?: Record<string, string>,
    selectedImage?: string
  ) => void;
  removeFromCart: (itemKey: string) => void;
  updateQuantity: (itemKey: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Cargar del localStorage solo en cliente tras el primer renderizado
  useEffect(() => {
    const saved = localStorage.getItem("kamaluso_cart");
    if (saved) {
      try {
        setCart(JSON.parse(saved));
      } catch (e) {
        console.error("Error al cargar carrito guardado", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Guardar en localStorage solo después de que el estado inicial se haya cargado
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("kamaluso_cart", JSON.stringify(cart));
    }
  }, [cart, isLoaded]);

  const addToCart = (
    product: Product,
    quantity: number = 1,
    openDrawer: boolean = false,
    selectedOptions?: Record<string, string>,
    selectedImage?: string
  ) => {
    const cleanOptions =
      selectedOptions && Object.keys(selectedOptions).length > 0
        ? selectedOptions
        : undefined;
    const targetKey = getCartItemKey(product.id, cleanOptions);

    setCart((prev) => {
      const existing = prev.find(
        (item) => getCartItemKey(item.product.id, item.selectedOptions) === targetKey
      );
      if (existing) {
        return prev.map((item) =>
          getCartItemKey(item.product.id, item.selectedOptions) === targetKey
            ? {
                ...item,
                quantity: item.quantity + quantity,
                selectedImage: selectedImage || item.selectedImage,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          product,
          quantity,
          ...(cleanOptions ? { selectedOptions: cleanOptions } : {}),
          ...(selectedImage ? { selectedImage } : {}),
        },
      ];
    });
    if (openDrawer) {
      setIsCartOpen(true);
    }
  };

  const removeFromCart = (itemKey: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => getCartItemKey(item.product.id, item.selectedOptions) !== itemKey
      )
    );
  };

  const updateQuantity = (itemKey: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemKey);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        getCartItemKey(item.product.id, item.selectedOptions) === itemKey
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe ser usado dentro de un CartProvider");
  }
  return context;
}
