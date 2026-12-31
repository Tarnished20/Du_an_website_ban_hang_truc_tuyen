"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiFetch } from "@/lib/api";
import { useWishlist } from "@/lib/wishlist-context";
import { Button } from "@/components/ui/button";
import { formatVND, isValidVnPhone } from "@/lib/utils";

interface AddressRecord {
  id: number;
  label?: string | null;
  recipientName: string;
  recipientPhone: string;
  addressLine: string;
  isDefault: boolean;
}

interface WishlistRecord {
  id: number;
  productId: number;
  product: {
    id: number;
    title: string;
    slug: string;
    price: number;
    discountPercentage: number;
    srcUrl: string;
    rating: number;
    reviewCount?: number;
  };
}

export default function ProfileExtras() {
  const { toggle } = useWishlist();
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [wishlist, setWishlist] = useState<WishlistRecord[]>([]);
  const [addrForm, setAddrForm] = useState({
    label: "",
    recipientName: "",
    recipientPhone: "",
    addressLine: "",
    isDefault: false,
  });
  const [addrMsg, setAddrMsg] = useState("");
  const [addrErr, setAddrErr] = useState("");
  const [savingAddr, setSavingAddr] = useState(false);

  const loadExtras = useCallback(async () => {
    try {
      const [addrRes, wishRes] = await Promise.all([
        apiFetch<AddressRecord[]>("/addresses"),
        apiFetch<WishlistRecord[]>("/wishlist"),
      ]);
      setAddresses(addrRes);
      setWishlist(wishRes);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    loadExtras();
  }, [loadExtras]);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrMsg("");
    setAddrErr("");
    if (!isValidVnPhone(addrForm.recipientPhone)) {
      setAddrErr(
        "Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678 hoặc +84912345678).",
      );
      return;
    }
    setSavingAddr(true);
    try {
      await apiFetch("/addresses", {
        method: "POST",
        body: JSON.stringify(addrForm),
      });
      setAddrForm({
        label: "",
        recipientName: "",
        recipientPhone: "",
        addressLine: "",
        isDefault: false,
      });
      setAddrMsg("Đã thêm địa chỉ giao hàng mới.");
      await loadExtras();
    } catch (err: any) {
      setAddrErr(err?.message || "Không thể thêm địa chỉ");
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await apiFetch(`/addresses/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isDefault: true }),
      });
      await loadExtras();
    } catch (err: any) {
      setAddrErr(err?.message || "Không thể đặt địa chỉ mặc định");
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      await apiFetch(`/addresses/${id}`, { method: "DELETE" });
      await loadExtras();
    } catch (err: any) {
      setAddrErr(err?.message || "Không thể xóa địa chỉ");
    }
  };

  const handleRemoveWishlist = async (productId: number) => {
    try {
      await toggle(productId);
      setWishlist((prev) => prev.filter((item) => item.productId !== productId));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8 pt-4">
      {/* SẢN PHẨM YÊU THÍCH */}
      <section className="border border-black/10 rounded-[20px] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold">
            Sản phẩm yêu thích ({wishlist.length})
          </h2>
          <Button asChild variant="outline" className="rounded-full text-xs h-8">
            <Link href="/shop">Khám phá thêm</Link>
          </Button>
        </div>

        {wishlist.length === 0 ? (
          <p className="text-sm text-black/60">
            Bạn chưa lưu sản phẩm yêu thích nào. Nhấn biểu tượng trái tim trên
            sản phẩm để lưu lại nhé.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {wishlist.map((item) => {
              const p = item.product;
              const finalPrice =
                p.discountPercentage > 0
                  ? Math.round(p.price - (p.price * p.discountPercentage) / 100)
                  : p.price;
              return (
                <div
                  key={item.id}
                  className="border border-black/10 rounded-xl p-3 flex gap-3 items-center"
                >
                  <Link
                    href={`/shop/product/${p.id}/${p.slug}`}
                    className="w-16 h-16 rounded-lg bg-[#F0EEED] overflow-hidden shrink-0"
                  >
                    <Image
                      src={p.srcUrl}
                      alt={p.title}
                      width={64}
                      height={64}
                      className="w-full h-full object-contain"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/shop/product/${p.id}/${p.slug}`}
                      className="text-sm font-semibold line-clamp-1 hover:underline"
                    >
                      {p.title}
                    </Link>
                    <p className="text-xs font-bold mt-0.5">
                      {formatVND(finalPrice)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRemoveWishlist(p.id)}
                      className="text-[11px] text-red-600 hover:underline mt-1"
                    >
                      Bỏ yêu thích
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SỔ ĐỊA CHỈ GIAO HÀNG */}
      <section className="border border-black/10 rounded-[20px] p-6 space-y-5">
        <h2 className="text-xl font-bold">
          Sổ địa chỉ giao hàng ({addresses.length})
        </h2>

        {addresses.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="border border-black/10 rounded-xl p-4 space-y-1.5 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {addr.label || "Địa chỉ nhận hàng"}{" "}
                    {addr.isDefault && (
                      <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] bg-black text-white">
                        Mặc định
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="text-blue-700 hover:underline"
                      >
                        Đặt mặc định
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-red-600 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
                <p className="text-xs text-black/80">
                  {addr.recipientName} • {addr.recipientPhone}
                </p>
                <p className="text-xs text-black/60">{addr.addressLine}</p>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleAddAddress}
          className="border-t border-black/10 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <input
            type="text"
            placeholder="Nhãn (vd: Nhà riêng, Văn phòng)"
            value={addrForm.label}
            onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
            className="rounded-xl border border-black/15 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            minLength={2}
            placeholder="Tên người nhận"
            value={addrForm.recipientName}
            onChange={(e) =>
              setAddrForm({ ...addrForm, recipientName: e.target.value })
            }
            className="rounded-xl border border-black/15 px-3 py-2 text-sm"
          />
          <input
            type="tel"
            required
            placeholder="SĐT (0912345678 hoặc +84...)"
            value={addrForm.recipientPhone}
            onChange={(e) =>
              setAddrForm({ ...addrForm, recipientPhone: e.target.value })
            }
            className="rounded-xl border border-black/15 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            minLength={5}
            placeholder="Địa chỉ chi tiết (Số nhà, đường, quận/huyện...)"
            value={addrForm.addressLine}
            onChange={(e) =>
              setAddrForm({ ...addrForm, addressLine: e.target.value })
            }
            className="rounded-xl border border-black/15 px-3 py-2 text-sm"
          />
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={addrForm.isDefault}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, isDefault: e.target.checked })
                }
              />
              Đặt làm địa chỉ mặc định
            </label>
            <Button
              type="submit"
              disabled={savingAddr}
              className="rounded-full bg-black text-xs h-9 px-5"
            >
              {savingAddr ? "Đang lưu..." : "Thêm địa chỉ"}
            </Button>
          </div>
          {addrErr && (
            <p className="sm:col-span-2 text-xs text-red-600">{addrErr}</p>
          )}
          {addrMsg && (
            <p className="sm:col-span-2 text-xs text-emerald-700">{addrMsg}</p>
          )}
        </form>
      </section>
    </div>
  );
}
