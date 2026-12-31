"use client";

import BreadcrumbCart from "@/components/cart-page/BreadcrumbCart";
import ProductCard from "@/components/cart-page/ProductCard";
import { Button } from "@/components/ui/button";
import InputGroup from "@/components/ui/input-group";
import { cn, formatVND } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";
import { FaArrowRight } from "react-icons/fa6";
import { MdOutlineLocalOffer } from "react-icons/md";
import { TbBasketExclamation } from "react-icons/tb";
import React, { useCallback, useEffect, useState } from "react";
import { RootState } from "@/lib/store";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import { setSelectedVoucherCode } from "@/lib/features/carts/cartsSlice";

interface AvailableVoucher {
  id: number;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minOrderAmount: number;
  isFirstOrderOnly: boolean;
  eligible: boolean;
  reason: string | null;
}

export default function CartPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { cart, totalPrice, adjustedTotalPrice, selectedVoucherCode } =
    useAppSelector((state: RootState) => state.carts);

  const [vouchers, setVouchers] = useState<AvailableVoucher[]>([]);
  const [promoCode, setPromoCode] = useState(selectedVoucherCode || "");
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [promoMsg, setPromoMsg] = useState("");
  const [promoError, setPromoError] = useState("");

  useEffect(() => {
    apiFetch<AvailableVoucher[]>("/vouchers/available")
      .then(setVouchers)
      .catch(() => setVouchers([]));
  }, [user]);

  const validateCode = useCallback(
    async (codeToCheck: string) => {
      const code = codeToCheck.trim().toUpperCase();
      if (!code) {
        setVoucherDiscount(0);
        setPromoMsg("");
        setPromoError("");
        dispatch(setSelectedVoucherCode(null));
        return;
      }
      setPromoError("");
      setPromoMsg("");
      try {
        const res = await apiFetch<{
          code: string;
          description: string | null;
          discountAmount: number;
        }>("/vouchers/validate", {
          method: "POST",
          body: JSON.stringify({
            code,
            subtotal: Math.round(adjustedTotalPrice),
          }),
        });
        setVoucherDiscount(res.discountAmount);
        setPromoMsg(
          `Đã áp dụng mã ${res.code}: giảm ${formatVND(res.discountAmount)}`,
        );
        dispatch(setSelectedVoucherCode(res.code));
      } catch (err: any) {
        setVoucherDiscount(0);
        setPromoError(err?.message || "Mã voucher không hợp lệ");
        dispatch(setSelectedVoucherCode(null));
      }
    },
    [adjustedTotalPrice, dispatch],
  );

  useEffect(() => {
    if (selectedVoucherCode && adjustedTotalPrice > 0) {
      setPromoCode(selectedVoucherCode);
      validateCode(selectedVoucherCode);
    } else if (!selectedVoucherCode) {
      setVoucherDiscount(0);
    }
  }, [selectedVoucherCode, adjustedTotalPrice, validateCode]);

  if (user?.role === "ADMIN" || user?.role === "STAFF") {
    return (
      <main className="max-w-frame mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-black/70">
          Tài khoản {user.role === "ADMIN" ? "Quản trị viên" : "Nhân viên"} không
          sử dụng giỏ hàng mua sắm.
        </p>
        <Button asChild className="rounded-full bg-black px-6">
          <Link href="/admin">Về trang Quản trị</Link>
        </Button>
      </main>
    );
  }

  const productDiscountDiff = Math.max(
    0,
    Math.round(totalPrice - adjustedTotalPrice),
  );
  const productDiscountPercent =
    totalPrice > 0 ? Math.round((productDiscountDiff / totalPrice) * 100) : 0;
  const finalPayable = Math.max(
    0,
    Math.round(adjustedTotalPrice - voucherDiscount),
  );

  return (
    <main className="pb-20">
      <div className="max-w-frame mx-auto px-4 xl:px-0">
        {cart && cart.items.length > 0 ? (
          <>
            <BreadcrumbCart />
            <h2
              className={cn([
                integralCF.className,
                "font-bold text-[32px] md:text-[40px] text-black uppercase mb-5 md:mb-6",
              ])}
            >
              GIỎ HÀNG CỦA BẠN
            </h2>
            <div className="flex flex-col lg:flex-row space-y-5 lg:space-y-0 lg:space-x-5 items-start">
              <div className="w-full p-3.5 md:px-6 flex-col space-y-4 md:space-y-6 rounded-[20px] border border-black/10">
                {cart?.items.map((product, idx, arr) => (
                  <React.Fragment
                    key={`${product.id}-${product.attributes.join("-")}-${idx}`}
                  >
                    <ProductCard data={product} />
                    {arr.length - 1 !== idx && (
                      <hr className="border-t-black/10" />
                    )}
                  </React.Fragment>
                ))}
              </div>
              <div className="w-full lg:max-w-[505px] p-5 md:px-6 flex-col space-y-4 md:space-y-5 rounded-[20px] border border-black/10">
                <h6 className="text-xl md:text-2xl font-bold text-black">
                  Tóm tắt đơn hàng
                </h6>
                <div className="flex flex-col space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="md:text-lg text-black/60">Tạm tính</span>
                    <span className="md:text-lg font-bold">
                      {formatVND(totalPrice)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="md:text-lg text-black/60">
                      Giảm giá sản phẩm (-{productDiscountPercent}%)
                    </span>
                    <span className="md:text-lg font-bold text-red-600">
                      -{formatVND(productDiscountDiff)}
                    </span>
                  </div>
                  {voucherDiscount > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="md:text-lg text-black/60">
                        Voucher ({selectedVoucherCode})
                      </span>
                      <span className="md:text-lg font-bold text-emerald-700">
                        -{formatVND(voucherDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="md:text-lg text-black/60">
                      Phí giao hàng
                    </span>
                    <span className="md:text-lg font-bold">Miễn phí</span>
                  </div>
                  <hr className="border-t-black/10" />
                  <div className="flex items-center justify-between">
                    <span className="md:text-xl text-black font-medium">
                      Tổng cộng
                    </span>
                    <span className="text-xl md:text-2xl font-bold">
                      {formatVND(finalPayable)}
                    </span>
                  </div>
                </div>

                {/* Chọn Voucher khả dụng */}
                <div className="space-y-2.5 pt-1">
                  <p className="text-sm font-semibold text-black">
                    Chọn Voucher ưu đãi
                  </p>
                  {vouchers.length > 0 && (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {vouchers.map((v) => {
                        const isSelected = selectedVoucherCode === v.code;
                        const labelValue =
                          v.discountType === "PERCENTAGE"
                            ? `Giảm ${v.discountValue}%`
                            : `Giảm ${formatVND(v.discountValue)}`;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={!v.eligible}
                            onClick={() => {
                              if (isSelected) {
                                setPromoCode("");
                                validateCode("");
                              } else {
                                setPromoCode(v.code);
                                validateCode(v.code);
                              }
                            }}
                            className={cn(
                              "w-full text-left border rounded-xl px-3 py-2 text-xs transition-colors flex items-center justify-between gap-2",
                              isSelected
                                ? "border-black bg-black/5"
                                : "border-black/15 hover:border-black/40",
                              !v.eligible &&
                                "opacity-50 cursor-not-allowed bg-gray-50",
                            )}
                          >
                            <div>
                              <span className="font-bold text-black">
                                {v.code}
                              </span>{" "}
                              <span className="text-emerald-700 font-semibold">
                                ({labelValue})
                              </span>
                              <p className="text-[11px] text-black/60">
                                {v.reason || v.description || "Áp dụng cho đơn hàng"}
                              </p>
                            </div>
                            <span className="text-[11px] font-semibold underline shrink-0">
                              {isSelected ? "Bỏ chọn" : "Chọn"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex space-x-3">
                    <InputGroup className="bg-[#F0F0F0]">
                      <InputGroup.Text>
                        <MdOutlineLocalOffer className="text-black/40 text-2xl" />
                      </InputGroup.Text>
                      <InputGroup.Input
                        type="text"
                        name="code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="Nhập mã voucher..."
                        className="bg-transparent placeholder:text-black/40 uppercase"
                      />
                    </InputGroup>
                    <Button
                      type="button"
                      onClick={() => validateCode(promoCode)}
                      className="bg-black rounded-full w-full max-w-[119px] h-[48px]"
                    >
                      Áp dụng
                    </Button>
                  </div>
                  {promoMsg && (
                    <p className="text-xs text-emerald-700">{promoMsg}</p>
                  )}
                  {promoError && (
                    <p className="text-xs text-red-600">{promoError}</p>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={() => router.push("/checkout")}
                  className="text-sm md:text-base font-medium bg-black rounded-full w-full py-4 h-[54px] md:h-[60px] group"
                >
                  Tiến hành thanh toán{" "}
                  <FaArrowRight className="text-xl ml-2 group-hover:translate-x-1 transition-all" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center flex-col text-gray-400 mt-32 mb-20">
            <TbBasketExclamation strokeWidth={1} className="text-6xl" />
            <span className="block mb-4 text-black/70">
              Giỏ hàng của bạn đang trống.
            </span>
            <Button className="rounded-full px-6" asChild>
              <Link href="/shop">Mua sắm ngay</Link>
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
