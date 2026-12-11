"use client";

import React, { useState } from "react";
import { Product, InteriorOption } from "@/types";
import { ProductGallery } from "./ProductGallery";
import { AddToCartDetail } from "./AddToCartDetail";

interface ProductDetailShowcaseProps {
  product: Product;
  displayName: string;
  topDetails: React.ReactNode;
  bottomDetails: React.ReactNode;
}

export function ProductDetailShowcase({
  product,
  displayName,
  topDetails,
  bottomDetails,
}: ProductDetailShowcaseProps) {
  const [selectedInterior, setSelectedInterior] = useState<InteriorOption | null>(null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-12 items-start bg-white p-6 sm:p-10 rounded-3xl border border-slate-100 shadow-sm">
      {/* Left: Image gallery (Sticky en desktop, sincronizada con diseño interior elegido) */}
      <div className="lg:sticky lg:top-24 self-start">
        <ProductGallery
          images={product.images}
          productName={displayName}
          badge={product.badge}
          overrideImage={
            selectedInterior?.image
              ? { src: selectedInterior.image, caption: selectedInterior.label }
              : null
          }
        />
      </div>

      {/* Right: Info (SSR) + Selector interactivo y Carrito */}
      <div className="space-y-6">
        {topDetails}

        <AddToCartDetail
          product={product}
          selectedInterior={selectedInterior}
          onSelectInterior={setSelectedInterior}
        />

        {bottomDetails}
      </div>
    </div>
  );
}
