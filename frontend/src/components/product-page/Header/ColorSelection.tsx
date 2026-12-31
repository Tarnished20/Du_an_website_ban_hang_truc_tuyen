"use client";

import {
  Color,
  setColorSelection,
} from "@/lib/features/products/productsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { RootState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ProductVariant } from "@/types/product.types";
import React, { useEffect, useMemo } from "react";
import { IoMdCheckmark } from "react-icons/io";

const defaultColorsData: Color[] = [
  { name: "Nâu", code: "bg-[#4F4631]" },
  { name: "Xanh rêu", code: "bg-[#314F4A]" },
  { name: "Xanh navy", code: "bg-[#31344F]" },
];

const ColorSelection = ({ variants }: { variants?: ProductVariant[] }) => {
  const { colorSelection } = useAppSelector(
    (state: RootState) => state.products,
  );
  const dispatch = useAppDispatch();

  const colorsData = useMemo(() => {
    if (!variants || variants.length === 0) return defaultColorsData;
    const map = new Map<string, Color>();
    for (const v of variants) {
      if (!map.has(v.colorName)) {
        map.set(v.colorName, { name: v.colorName, code: v.colorCode });
      }
    }
    return Array.from(map.values());
  }, [variants]);

  useEffect(() => {
    if (
      colorsData.length > 0 &&
      !colorsData.some((c) => c.name === colorSelection.name)
    ) {
      dispatch(setColorSelection(colorsData[0]));
    }
  }, [colorsData, colorSelection.name, dispatch]);

  return (
    <div className="flex flex-col">
      <span className="text-sm sm:text-base text-black/60 mb-4">
        Chọn màu sắc:{" "}
        <strong className="text-black font-medium">{colorSelection.name}</strong>
      </span>
      <div className="flex items-center flex-wrap space-x-3 sm:space-x-4">
        {colorsData.map((color, index) => (
          <button
            key={index}
            type="button"
            title={color.name}
            className={cn([
              color.code,
              "rounded-full w-9 sm:w-10 h-9 sm:h-10 flex items-center justify-center border border-black/20",
            ])}
            onClick={() => dispatch(setColorSelection(color))}
          >
            {colorSelection.name === color.name && (
              <IoMdCheckmark className="text-base text-white" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ColorSelection;
