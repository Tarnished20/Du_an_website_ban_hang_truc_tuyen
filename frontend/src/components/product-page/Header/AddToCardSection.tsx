"use client";

import CartCounter from "@/components/ui/CartCounter";
import React, { useMemo, useState } from "react";
import AddToCartBtn from "./AddToCartBtn";
import { Product } from "@/types/product.types";
import { useAppSelector } from "@/lib/hooks/redux";
import { RootState } from "@/lib/store";

const AddToCardSection = ({ data }: { data: Product }) => {
  const [quantity, setQuantity] = useState<number>(1);
  const { sizeSelection, colorSelection } = useAppSelector(
    (state: RootState) => state.products,
  );

  const selectedVariant = useMemo(() => {
    if (!data.variants || data.variants.length === 0) return null;
    return (
      data.variants.find(
        (v) =>
          v.colorName === colorSelection.name && v.size === sizeSelection,
      ) ?? null
    );
  }, [data.variants, colorSelection.name, sizeSelection]);

  const availableStock = selectedVariant ? selectedVariant.stock : null;

  return (
    <div className="space-y-3">
      {availableStock !== null && (
        <p className="text-xs sm:text-sm">
          Tình trạng kho ({colorSelection.name} - {sizeSelection}):{" "}
          {availableStock > 0 ? (
            <strong className="text-emerald-700">
              Còn {availableStock} sản phẩm
            </strong>
          ) : (
            <strong className="text-red-600">Hết hàng</strong>
          )}
        </p>
      )}
      <div className="fixed md:relative w-full bg-white border-t md:border-none border-black/5 bottom-0 left-0 p-4 md:p-0 z-10 flex items-center justify-between sm:justify-start md:justify-center">
        <CartCounter onAdd={setQuantity} onRemove={setQuantity} />
        <AddToCartBtn
          data={{ ...data, quantity }}
          availableStock={availableStock}
        />
      </div>
    </div>
  );
};

export default AddToCardSection;
