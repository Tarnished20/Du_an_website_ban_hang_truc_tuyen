"use client";

import { setSizeSelection } from "@/lib/features/products/productsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { RootState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ProductVariant } from "@/types/product.types";
import React, { useEffect, useMemo } from "react";

const defaultSizes = ["S", "M", "L", "XL"];

const SizeSelection = ({ variants }: { variants?: ProductVariant[] }) => {
  const { sizeSelection, colorSelection } = useAppSelector(
    (state: RootState) => state.products,
  );
  const dispatch = useAppDispatch();

  const sizes = useMemo(() => {
    if (!variants || variants.length === 0) return defaultSizes;
    return Array.from(new Set(variants.map((v) => v.size)));
  }, [variants]);

  useEffect(() => {
    if (sizes.length > 0 && !sizes.includes(sizeSelection)) {
      dispatch(setSizeSelection(sizes[0]));
    }
  }, [sizes, sizeSelection, dispatch]);

  const getStockForSize = (size: string): number | null => {
    if (!variants || variants.length === 0) return null;
    const match = variants.find(
      (v) => v.size === size && v.colorName === colorSelection.name,
    );
    return match ? match.stock : 0;
  };

  return (
    <div className="flex flex-col">
      <span className="text-sm sm:text-base text-black/60 mb-4">
        Chọn kích cỡ:{" "}
        <strong className="text-black font-medium">{sizeSelection}</strong>
      </span>
      <div className="flex items-center flex-wrap gap-2 lg:gap-3">
        {sizes.map((size, index) => {
          const stock = getStockForSize(size);
          const outOfStock = stock !== null && stock <= 0;
          return (
            <button
              key={index}
              type="button"
              className={cn([
                "bg-[#F0F0F0] flex items-center justify-center px-5 lg:px-6 py-2.5 lg:py-3 text-sm lg:text-base rounded-full max-h-[46px] transition-colors",
                sizeSelection === size && "bg-black font-medium text-white",
                outOfStock && "opacity-50 line-through",
              ])}
              onClick={() => dispatch(setSizeSelection(size))}
            >
              {size}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SizeSelection;
