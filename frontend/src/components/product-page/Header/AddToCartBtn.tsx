"use client";

import { addToCart } from "@/lib/features/carts/cartsSlice";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { RootState } from "@/lib/store";
import { Product } from "@/types/product.types";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import React, { useMemo, useState } from "react";

const AddToCartBtn = ({
  data,
  availableStock,
}: {
  data: Product & { quantity: number };
  availableStock: number | null;
}) => {
  const dispatch = useAppDispatch();
  const { user, syncDbCart } = useAuth();
  const { sizeSelection, colorSelection } = useAppSelector(
    (state: RootState) => state.products,
  );
  const cartItems = useAppSelector(
    (state: RootState) => state.carts.cart?.items ?? [],
  );
  const [added, setAdded] = useState(false);

  const qtyInCart = useMemo(() => {
    const existing = cartItems.find(
      (i) =>
        i.id === data.id &&
        i.attributes[0] === sizeSelection &&
        i.attributes[1] === colorSelection.name,
    );
    return existing ? existing.quantity : 0;
  }, [cartItems, data.id, sizeSelection, colorSelection.name]);

  const isStaffOrAdmin = user?.role === "ADMIN" || user?.role === "STAFF";
  const isOutOfStock = availableStock !== null && availableStock <= 0;
  const exceedsStock =
    availableStock !== null && qtyInCart + data.quantity > availableStock;

  if (isStaffOrAdmin) {
    return (
      <div className="w-full ml-3 sm:ml-5 rounded-full h-11 md:h-[52px] bg-[#F0F0F0] text-black/60 text-xs sm:text-sm flex items-center justify-center px-4 text-center">
        Tài khoản {user?.role === "ADMIN" ? "Quản trị" : "Nhân viên"} không dùng giỏ hàng
      </div>
    );
  }

  const handleAdd = async () => {
    if (isOutOfStock || exceedsStock) return;

    dispatch(
      addToCart({
        id: data.id,
        name: data.title,
        srcUrl: data.srcUrl,
        price: data.price,
        attributes: [sizeSelection, colorSelection.name],
        discount: data.discount,
        quantity: data.quantity,
      }),
    );

    if (user?.role === "USER") {
      try {
        await apiFetch("/cart/items", {
          method: "POST",
          body: JSON.stringify({
            productId: data.id,
            size: sizeSelection,
            colorName: colorSelection.name,
            quantity: data.quantity,
          }),
        });
        await syncDbCart();
      } catch {
        // fallback stays in redux
      }
    }

    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <button
      type="button"
      disabled={isOutOfStock || exceedsStock}
      title={
        exceedsStock
          ? `Bạn đã có ${qtyInCart} sản phẩm trong giỏ (tồn kho: ${availableStock})`
          : undefined
      }
      className="bg-black w-full ml-3 sm:ml-5 rounded-full h-11 md:h-[52px] text-sm sm:text-base text-white hover:bg-black/80 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      onClick={handleAdd}
    >
      {isOutOfStock
        ? "Hết hàng"
        : exceedsStock
          ? `Vượt tồn kho (đã có ${qtyInCart} trong giỏ)`
          : added
            ? "✓ Đã thêm vào giỏ hàng"
            : "Thêm vào giỏ hàng"}
    </button>
  );
};

export default AddToCartBtn;
