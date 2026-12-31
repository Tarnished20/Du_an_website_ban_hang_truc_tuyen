import React from "react";
import { Product } from "@/types/product.types";

export type SpecItem = {
  label: string;
  value: string;
};

const ProductDetails = ({ product }: { product?: Product }) => {
  const specsData: SpecItem[] = [
    {
      label: "Thành phần chất liệu",
      value: product?.material?.trim() || "100% Cotton",
    },
    {
      label: "Hướng dẫn bảo quản",
      value:
        product?.careInstructions?.trim() ||
        "Giặt máy nước ấm/lạnh, sấy nhẹ",
    },
    {
      label: "Kiểu dáng",
      value:
        product?.fitType?.trim() || "Dáng suông cổ điển (Classic Fit)",
    },
    {
      label: "Họa tiết",
      value: product?.pattern?.trim() || "Trơn",
    },
  ];

  return (
    <>
      {specsData.map((item, i) => (
        <div className="grid grid-cols-3" key={i}>
          <div>
            <p className="text-sm py-3 w-full leading-7 lg:py-4 pr-2 text-neutral-500">
              {item.label}
            </p>
          </div>
          <div className="col-span-2 py-3 lg:py-4 border-b">
            <p className="text-sm w-full leading-7 text-neutral-800 font-medium">
              {item.value}
            </p>
          </div>
        </div>
      ))}
    </>
  );
};

export default ProductDetails;
