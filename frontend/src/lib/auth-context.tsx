"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, TOKEN_STORAGE_KEY } from "./api";
import { useAppDispatch, useAppSelector } from "./hooks/redux";
import { CartItem, clearCart, setCartItems } from "./features/carts/cartsSlice";
import { RootState } from "./store";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  role: "USER" | "STAFF" | "ADMIN";
  isVerified?: boolean;
  isActive?: boolean;
  createdAt?: string;
}

interface BackendCartResponse {
  items: Array<{
    id: number;
    productId: number;
    colorName: string;
    size: string;
    quantity: number;
    product: {
      id: number;
      title: string;
      srcUrl: string;
      price: number;
      discountPercentage: number;
      discountAmount: number;
    };
  }>;
}

function mapDbCartItems(res: BackendCartResponse): CartItem[] {
  return (res.items || []).map((item) => ({
    dbItemId: item.id,
    id: item.product.id,
    name: item.product.title,
    srcUrl: item.product.srcUrl,
    price: item.product.price,
    attributes: [item.size, item.colorName],
    discount: {
      percentage: item.product.discountPercentage || 0,
      amount: item.product.discountAmount || 0,
    },
    quantity: item.quantity,
  }));
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
  }) => Promise<{ requiresOtp: boolean; email: string; message: string }>;
  verifyRegisterOtp: (email: string, otp: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  syncDbCart: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const guestCartItems = useAppSelector(
    (state: RootState) => state.carts.cart?.items ?? [],
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadUserDbCart = useCallback(
    async (authToken: string, role: AuthUser["role"]) => {
      if (role !== "USER") {
        dispatch(clearCart());
        return;
      }
      try {
        const res = await apiFetch<BackendCartResponse>("/cart", {
          token: authToken,
        });
        dispatch(setCartItems(mapDbCartItems(res)));
      } catch {
        // ignore
      }
    },
    [dispatch],
  );

  const syncDbCart = useCallback(async () => {
    const saved =
      typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEY)
        : null;
    if (!saved || !user || user.role !== "USER") return;
    await loadUserDbCart(saved, user.role);
  }, [user, loadUserDbCart]);

  const refreshUser = useCallback(async () => {
    const saved =
      typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEY)
        : null;
    if (!saved) {
      setToken(null);
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const me = await apiFetch<AuthUser>("/auth/me", { token: saved });
      setToken(saved);
      setUser(me);
      await loadUserDbCart(saved, me.role);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setToken(null);
      setUser(null);
      dispatch(clearCart());
    } finally {
      setLoading(false);
    }
  }, [dispatch, loadUserDbCart]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const mergeGuestCartAndLoad = async (
    authToken: string,
    role: AuthUser["role"],
  ) => {
    if (role !== "USER") {
      dispatch(clearCart());
      return;
    }
    try {
      if (guestCartItems.length > 0) {
        const synced = await apiFetch<BackendCartResponse>("/cart/sync", {
          method: "POST",
          token: authToken,
          body: JSON.stringify({
            items: guestCartItems.map((i) => ({
              productId: i.id,
              size: i.attributes[0] || "L",
              colorName: i.attributes[1] || "Nâu",
              quantity: i.quantity,
            })),
          }),
        });
        dispatch(setCartItems(mapDbCartItems(synced)));
      } else {
        await loadUserDbCart(authToken, role);
      }
    } catch {
      // ignore
    }
  };

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ accessToken: string; user: AuthUser }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
    );
    localStorage.setItem(TOKEN_STORAGE_KEY, res.accessToken);
    setToken(res.accessToken);
    setUser(res.user);
    await mergeGuestCartAndLoad(res.accessToken, res.user.role);
    return res.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
  }) => {
    return apiFetch<{ requiresOtp: boolean; email: string; message: string }>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  };

  const verifyRegisterOtp = async (email: string, otp: string) => {
    const res = await apiFetch<{ accessToken: string; user: AuthUser }>(
      "/auth/verify-otp",
      {
        method: "POST",
        body: JSON.stringify({ email, otp }),
      },
    );
    localStorage.setItem(TOKEN_STORAGE_KEY, res.accessToken);
    setToken(res.accessToken);
    setUser(res.user);
    await mergeGuestCartAndLoad(res.accessToken, res.user.role);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    dispatch(clearCart());
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        verifyRegisterOtp,
        logout,
        refreshUser,
        syncDbCart,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider");
  }
  return ctx;
}
