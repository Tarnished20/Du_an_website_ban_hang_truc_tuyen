"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiFetch } from "./api";
import { useAuth } from "./auth-context";

interface WishlistContextValue {
  ids: Set<number>;
  toggle: (productId: number) => Promise<boolean>;
  refresh: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue>({
  ids: new Set(),
  toggle: async () => false,
  refresh: async () => {},
});

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [ids, setIds] = useState<Set<number>>(new Set());

  const refresh = useCallback(async () => {
    if (!user) {
      setIds(new Set());
      return;
    }
    try {
      const items = await apiFetch<Array<{ productId: number }>>("/wishlist");
      setIds(new Set(items.map((i) => i.productId)));
    } catch {
      // Keep current state on transient errors
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(async (productId: number) => {
    const res = await apiFetch<{ wishlisted: boolean; productId: number }>(
      `/wishlist/${productId}/toggle`,
      { method: "POST" },
    );
    setIds((prev) => {
      const next = new Set(prev);
      if (res.wishlisted) {
        next.add(productId);
      } else {
        next.delete(productId);
      }
      return next;
    });
    return res.wishlisted;
  }, []);

  return (
    <WishlistContext.Provider value={{ ids, toggle, refresh }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
