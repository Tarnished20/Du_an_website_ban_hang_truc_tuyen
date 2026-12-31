"use client";

import React from "react";
import CategoriesSection from "@/components/shop-page/filters/CategoriesSection";
import ColorsSection from "@/components/shop-page/filters/ColorsSection";
import DressStyleSection from "@/components/shop-page/filters/DressStyleSection";
import PriceSection from "@/components/shop-page/filters/PriceSection";
import SizeSection from "@/components/shop-page/filters/SizeSection";
import { Button } from "@/components/ui/button";

export interface ShopFilterState {
  category: string;
  style: string;
  priceRange: [number, number];
  color: string;
  size: string;
}

const Filters = ({
  filters,
  onChange,
  onApply,
  onReset,
}: {
  filters: ShopFilterState;
  onChange: (next: ShopFilterState) => void;
  onApply: () => void;
  onReset: () => void;
}) => {
  return (
    <>
      <hr className="border-t-black/10" />
      <CategoriesSection
        selected={filters.category}
        onSelect={(category) => onChange({ ...filters, category })}
      />
      <hr className="border-t-black/10" />
      <PriceSection
        value={filters.priceRange}
        onChange={(priceRange) => onChange({ ...filters, priceRange })}
      />
      <hr className="border-t-black/10" />
      <ColorsSection
        selected={filters.color}
        onSelect={(color) => onChange({ ...filters, color })}
      />
      <hr className="border-t-black/10" />
      <SizeSection
        selected={filters.size}
        onSelect={(size) => onChange({ ...filters, size })}
      />
      <hr className="border-t-black/10" />
      <DressStyleSection
        selected={filters.style}
        onSelect={(style) => onChange({ ...filters, style })}
      />
      <div className="space-y-2 pt-1">
        <Button
          type="button"
          onClick={onApply}
          className="bg-black w-full rounded-full text-sm font-medium py-4 h-12"
        >
          Áp dụng bộ lọc
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="w-full rounded-full text-sm font-medium py-3 h-10 border-black/15"
        >
          Xóa bộ lọc
        </Button>
      </div>
    </>
  );
};

export default Filters;
