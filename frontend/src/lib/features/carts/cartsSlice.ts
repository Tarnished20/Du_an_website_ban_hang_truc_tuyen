import { calcDiscountedPrice, compareArrays } from "@/lib/utils";
import { Discount } from "@/types/product.types";
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

const calcItemSubtotal = (data: CartItem, quantity?: number): number => {
  const unitFinal = calcDiscountedPrice(data.price, data.discount);
  return unitFinal * (quantity ?? data.quantity);
};

const recomputeTotals = (items: CartItem[]) => {
  let totalPrice = 0;
  let adjustedTotalPrice = 0;
  let totalQuantities = 0;
  for (const item of items) {
    totalPrice += item.price * item.quantity;
    adjustedTotalPrice += calcItemSubtotal(item);
    totalQuantities += item.quantity;
  }
  return { totalPrice, adjustedTotalPrice, totalQuantities };
};

export type RemoveCartItem = {
  id: number;
  attributes: string[];
};

export type CartItem = {
  dbItemId?: number;
  id: number;
  name: string;
  srcUrl: string;
  price: number;
  attributes: string[];
  discount: Discount;
  quantity: number;
};

export type Cart = {
  items: CartItem[];
  totalQuantities: number;
};

interface CartsState {
  cart: Cart | null;
  totalPrice: number;
  adjustedTotalPrice: number;
  selectedVoucherCode: string | null;
  action: "update" | "add" | "delete" | null;
}

const initialState: CartsState = {
  cart: null,
  totalPrice: 0,
  adjustedTotalPrice: 0,
  selectedVoucherCode: null,
  action: null,
};

export const cartsSlice = createSlice({
  name: "carts",
  initialState,
  reducers: {
    setCartItems: (state, action: PayloadAction<CartItem[]>) => {
      const items = action.payload;
      if (!items || items.length === 0) {
        state.cart = null;
        state.totalPrice = 0;
        state.adjustedTotalPrice = 0;
        state.action = null;
        return;
      }
      const totals = recomputeTotals(items);
      state.cart = {
        items,
        totalQuantities: totals.totalQuantities,
      };
      state.totalPrice = totals.totalPrice;
      state.adjustedTotalPrice = totals.adjustedTotalPrice;
      state.action = "update";
    },
    addToCart: (state, action: PayloadAction<CartItem>) => {
      const currentItems = state.cart?.items ? [...state.cart.items] : [];
      const existingIndex = currentItems.findIndex(
        (item) =>
          item.id === action.payload.id &&
          compareArrays(item.attributes, action.payload.attributes),
      );

      if (existingIndex >= 0) {
        currentItems[existingIndex] = {
          ...currentItems[existingIndex],
          quantity: currentItems[existingIndex].quantity + action.payload.quantity,
        };
      } else {
        currentItems.push(action.payload);
      }

      const totals = recomputeTotals(currentItems);
      state.cart = {
        items: currentItems,
        totalQuantities: totals.totalQuantities,
      };
      state.totalPrice = totals.totalPrice;
      state.adjustedTotalPrice = totals.adjustedTotalPrice;
      state.action = "add";
    },
    removeCartItem: (state, action: PayloadAction<RemoveCartItem>) => {
      if (state.cart === null) return;

      const updatedItems = state.cart.items
        .map((item) => {
          if (
            item.id === action.payload.id &&
            compareArrays(item.attributes, action.payload.attributes)
          ) {
            return { ...item, quantity: item.quantity - 1 };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);

      if (updatedItems.length === 0) {
        state.cart = null;
        state.totalPrice = 0;
        state.adjustedTotalPrice = 0;
        state.action = "delete";
        return;
      }

      const totals = recomputeTotals(updatedItems);
      state.cart = {
        items: updatedItems,
        totalQuantities: totals.totalQuantities,
      };
      state.totalPrice = totals.totalPrice;
      state.adjustedTotalPrice = totals.adjustedTotalPrice;
      state.action = "update";
    },
    remove: (
      state,
      action: PayloadAction<RemoveCartItem & { quantity: number }>,
    ) => {
      if (!state.cart) return;

      const updatedItems = state.cart.items.filter(
        (item) =>
          !(
            item.id === action.payload.id &&
            compareArrays(item.attributes, action.payload.attributes)
          ),
      );

      if (updatedItems.length === 0) {
        state.cart = null;
        state.totalPrice = 0;
        state.adjustedTotalPrice = 0;
        state.action = "delete";
        return;
      }

      const totals = recomputeTotals(updatedItems);
      state.cart = {
        items: updatedItems,
        totalQuantities: totals.totalQuantities,
      };
      state.totalPrice = totals.totalPrice;
      state.adjustedTotalPrice = totals.adjustedTotalPrice;
      state.action = "delete";
    },
    clearCart: (state) => {
      state.cart = null;
      state.totalPrice = 0;
      state.adjustedTotalPrice = 0;
      state.selectedVoucherCode = null;
      state.action = null;
    },
    setSelectedVoucherCode: (state, action: PayloadAction<string | null>) => {
      state.selectedVoucherCode = action.payload;
    },
  },
});

export const {
  setCartItems,
  addToCart,
  removeCartItem,
  remove,
  clearCart,
  setSelectedVoucherCode,
} = cartsSlice.actions;

export default cartsSlice.reducer;
