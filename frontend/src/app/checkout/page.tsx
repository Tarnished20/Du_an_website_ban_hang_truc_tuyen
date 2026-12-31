"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { RootState } from "@/lib/store";
import {
  clearCart,
  setSelectedVoucherCode,
} from "@/lib/features/carts/cartsSlice";
import { Button } from "@/components/ui/button";
import { cn, formatVND, isValidVnPhone } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";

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

interface CreatedOrderResponse {
  order: {
    id: number;
    orderCode: string;
    trackingCode?: string | null;
    totalAmount: number;
    voucherCode?: string | null;
    voucherDiscount?: number;
    paymentMethod: "COD" | "VNPAY";
    paymentStatus: "UNPAID" | "PAID" | "FAILED";
    status: string;
  };
  paymentUrl: string | null;
  vnpayConfigured: boolean;
}

export default function CheckoutPage() {
  const { user, loading: authLoading } = useAuth();
  const dispatch = useAppDispatch();
  const { cart, totalPrice, adjustedTotalPrice, selectedVoucherCode } =
    useAppSelector((state: RootState) => state.carts);

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "VNPAY">("COD");

  const [vouchers, setVouchers] = useState<AvailableVoucher[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<
    Array<{
      id: number;
      label?: string | null;
      recipientName: string;
      recipientPhone: string;
      addressLine: string;
      isDefault: boolean;
    }>
  >([]);
  const [voucherCodeInput, setVoucherCodeInput] = useState(
    selectedVoucherCode || "",
  );
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherMsg, setVoucherMsg] = useState("");
  const [voucherError, setVoucherError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdResult, setCreatedResult] =
    useState<CreatedOrderResponse | null>(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    if (user) {
      setRecipientName((prev) => prev || user.name || "");
      setRecipientPhone((prev) => prev || user.phone || "");
      setShippingAddress((prev) => prev || user.address || "");
      apiFetch<typeof savedAddresses>("/addresses")
        .then((addrs) => {
          setSavedAddresses(addrs);
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          if (def) {
            setRecipientName((prev) => prev || def.recipientName);
            setRecipientPhone((prev) => prev || def.recipientPhone);
            setShippingAddress((prev) => prev || def.addressLine);
          }
        })
        .catch(() => setSavedAddresses([]));
    }
    apiFetch<AvailableVoucher[]>("/vouchers/available")
      .then(setVouchers)
      .catch(() => setVouchers([]));
  }, [user]);

  const validateVoucher = useCallback(
    async (codeToCheck: string) => {
      const code = codeToCheck.trim().toUpperCase();
      if (!code) {
        setVoucherDiscount(0);
        setVoucherMsg("");
        setVoucherError("");
        dispatch(setSelectedVoucherCode(null));
        return;
      }
      setVoucherError("");
      setVoucherMsg("");
      try {
        const res = await apiFetch<{
          code: string;
          discountAmount: number;
        }>("/vouchers/validate", {
          method: "POST",
          body: JSON.stringify({
            code,
            subtotal: Math.round(adjustedTotalPrice),
          }),
        });
        setVoucherDiscount(res.discountAmount);
        setVoucherMsg(
          `Đã áp dụng ${res.code} (-${formatVND(res.discountAmount)})`,
        );
        dispatch(setSelectedVoucherCode(res.code));
      } catch (err: any) {
        setVoucherDiscount(0);
        setVoucherError(err?.message || "Mã voucher không hợp lệ");
        dispatch(setSelectedVoucherCode(null));
      }
    },
    [adjustedTotalPrice, dispatch],
  );

  useEffect(() => {
    if (selectedVoucherCode && adjustedTotalPrice > 0) {
      setVoucherCodeInput(selectedVoucherCode);
      validateVoucher(selectedVoucherCode);
    }
  }, [selectedVoucherCode, adjustedTotalPrice, validateVoucher]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.items.length === 0) return;

    setError("");
    if (!isValidVnPhone(recipientPhone)) {
      setError(
        "Số điện thoại nhận hàng không hợp lệ (ví dụ: 0912345678 hoặc +84912345678).",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<CreatedOrderResponse>("/orders", {
        method: "POST",
        body: JSON.stringify({
          recipientName,
          recipientPhone: recipientPhone.trim(),
          shippingAddress,
          note,
          voucherCode: selectedVoucherCode || undefined,
          paymentMethod,
          items: cart.items.map((item) => ({
            productId: item.id,
            size: item.attributes[0] || "L",
            colorName: item.attributes[1] || "Nâu",
            quantity: item.quantity,
          })),
        }),
      });
      setCreatedResult(res);
      dispatch(clearCart());
    } catch (err: any) {
      setError(err?.message || "Đặt hàng không thành công");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateSuccess = async () => {
    if (!createdResult) return;
    setSimulating(true);
    setError("");
    try {
      const res = await apiFetch<{ order: CreatedOrderResponse["order"] }>(
        `/orders/${createdResult.order.id}/simulate-payment`,
        { method: "POST" },
      );
      setCreatedResult({
        ...createdResult,
        order: res.order,
      });
    } catch (err: any) {
      setError(err?.message || "Không thể giả lập thanh toán");
    } finally {
      setSimulating(false);
    }
  };

  if (createdResult) {
    const { order, paymentUrl, vnpayConfigured } = createdResult;
    const isPaid = order.paymentStatus === "PAID";

    return (
      <main className="max-w-frame mx-auto px-4 py-12 flex justify-center">
        <div className="w-full max-w-xl border border-black/10 rounded-[20px] p-6 sm:p-8 text-center space-y-5">
          <h1
            className={cn([
              integralCF.className,
              "text-2xl sm:text-3xl uppercase",
            ])}
          >
            {isPaid || order.paymentMethod === "COD"
              ? "Đặt hàng thành công!"
              : "Chờ thanh toán VNPay"}
          </h1>
          <div className="bg-[#F5F5F5] rounded-2xl p-4 text-sm space-y-1.5">
            <p>
              Mã đơn hàng: <strong>{order.orderCode}</strong>
            </p>
            {order.trackingCode && (
              <p>
                Mã vận đơn: <strong>{order.trackingCode}</strong>
              </p>
            )}
            <p>
              Tổng thanh toán:{" "}
              <strong className="text-base">{formatVND(order.totalAmount)}</strong>
            </p>
            <p>
              Phương thức: <strong>{order.paymentMethod}</strong> — Trạng thái:{" "}
              <strong className={isPaid ? "text-green-700" : "text-amber-700"}>
                {isPaid ? "Đã thanh toán" : "Chưa thanh toán"}
              </strong>
            </p>
          </div>

          {order.paymentMethod === "VNPAY" && !isPaid && (
            <div className="space-y-3 pt-2">
              {paymentUrl ? (
                <Button
                  asChild
                  className="w-full rounded-full bg-blue-600 hover:bg-blue-700 h-12"
                >
                  <a href={paymentUrl}>Thanh toán qua cổng VNPay Sandbox</a>
                </Button>
              ) : (
                !vnpayConfigured && (
                  <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
                    Chưa cấu hình VNPay Sandbox trong `.env`. Bạn có thể dùng
                    nút giả lập bên dưới để test hoàn tất đơn hàng.
                  </p>
                )
              )}

              <Button
                type="button"
                onClick={handleSimulateSuccess}
                disabled={simulating}
                className="w-full rounded-full bg-emerald-600 hover:bg-emerald-700 h-12"
              >
                {simulating
                  ? "Đang xác nhận thanh toán..."
                  : "Giả lập thanh toán thành công (Demo/Test)"}
              </Button>
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
            <Button asChild className="rounded-full bg-black px-6">
              <Link href="/profile?tab=orders">Xem lịch sử đơn hàng</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full px-6">
              <Link href="/shop">Tiếp tục mua sắm</Link>
            </Button>
          </div>
        </div>
      </main>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <main className="max-w-frame mx-auto px-4 py-20 text-center">
        <p className="text-black/70 mb-4">
          Giỏ hàng của bạn đang trống, chưa thể thanh toán.
        </p>
        <Button asChild className="rounded-full bg-black px-6">
          <Link href="/shop">Quay lại cửa hàng</Link>
        </Button>
      </main>
    );
  }

  const finalPayable = Math.max(
    0,
    Math.round(adjustedTotalPrice - voucherDiscount),
  );

  return (
    <main className="max-w-frame mx-auto px-4 xl:px-0 py-10 pb-20">
      <h1
        className={cn([
          integralCF.className,
          "text-2xl md:text-4xl uppercase mb-6",
        ])}
      >
        Thanh toán & Đặt hàng
      </h1>

      {!authLoading && !user ? (
        <div className="border border-black/10 rounded-[20px] p-8 text-center space-y-4">
          <p className="text-black/70">
            Vui lòng đăng nhập để đặt hàng và theo dõi trạng thái đơn hàng.
          </p>
          <div className="flex justify-center gap-3">
            <Button asChild className="rounded-full bg-black px-6">
              <Link href="/login">Đăng nhập</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full px-6">
              <Link href="/register">Đăng ký</Link>
            </Button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-7 border border-black/10 rounded-[20px] p-6 space-y-4">
            <h2 className="text-xl font-bold">Thông tin giao hàng</h2>
            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-black/60">
                  Chọn nhanh từ Sổ địa chỉ:
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setRecipientName(addr.recipientName);
                        setRecipientPhone(addr.recipientPhone);
                        setShippingAddress(addr.addressLine);
                      }}
                      className="text-xs px-3 py-1.5 rounded-full border border-black/20 hover:bg-black hover:text-white transition-colors"
                    >
                      {addr.label || addr.recipientName}
                      {addr.isDefault ? " (Mặc định)" : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tên người nhận
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Số điện thoại nhận hàng (Việt Nam)
              </label>
              <input
                type="tel"
                required
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="0912345678 hoặc +84912345678"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Địa chỉ giao hàng
              </label>
              <textarea
                rows={2}
                required
                minLength={5}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Ghi chú (tùy chọn)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ví dụ: Giao giờ hành chính"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm"
              />
            </div>

            <div className="pt-2 space-y-2">
              <h2 className="text-xl font-bold mb-2">Phương thức thanh toán</h2>
              <label className="flex items-center gap-3 border border-black/15 rounded-xl p-3.5 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                />
                <div>
                  <div className="font-medium text-sm">
                    Thanh toán khi nhận hàng (COD)
                  </div>
                  <div className="text-xs text-black/60">
                    Thanh toán tiền mặt trực tiếp cho nhân viên giao hàng.
                  </div>
                </div>
              </label>
              <label className="flex items-center gap-3 border border-black/15 rounded-xl p-3.5 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "VNPAY"}
                  onChange={() => setPaymentMethod("VNPAY")}
                />
                <div>
                  <div className="font-medium text-sm">
                    Thanh toán trực tuyến VNPay Sandbox
                  </div>
                  <div className="text-xs text-black/60">
                    Hỗ trợ chuyển hướng cổng VNPay Sandbox hoặc giả lập thanh
                    toán thành công để kiểm thử.
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div className="lg:col-span-5 border border-black/10 rounded-[20px] p-6 space-y-4">
            <h2 className="text-xl font-bold">Đơn hàng của bạn</h2>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.items.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-black/60">
                      {item.attributes[0]} / {item.attributes[1]} ×{" "}
                      {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold">
                    {formatVND(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Chọn Voucher */}
            <div className="border-t border-black/10 pt-3 space-y-2">
              <p className="text-xs font-bold uppercase text-black/70">
                Chọn Voucher
              </p>
              {vouchers.length > 0 && (
                <select
                  value={selectedVoucherCode || ""}
                  onChange={(e) => {
                    const code = e.target.value;
                    setVoucherCodeInput(code);
                    validateVoucher(code);
                  }}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-xs bg-white"
                >
                  <option value="">-- Không áp dụng voucher --</option>
                  {vouchers.map((v) => (
                    <option key={v.id} value={v.code} disabled={!v.eligible}>
                      {v.code} —{" "}
                      {v.discountType === "PERCENTAGE"
                        ? `Giảm ${v.discountValue}%`
                        : `Giảm ${formatVND(v.discountValue)}`}
                      {!v.eligible && v.reason ? ` (${v.reason})` : ""}
                    </option>
                  ))}
                </select>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherCodeInput}
                  onChange={(e) => setVoucherCodeInput(e.target.value)}
                  placeholder="Hoặc nhập mã voucher"
                  className="flex-1 rounded-xl border border-black/15 px-3 py-2 text-xs uppercase"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => validateVoucher(voucherCodeInput)}
                  className="rounded-xl bg-black px-4"
                >
                  Áp dụng
                </Button>
              </div>
              {voucherMsg && (
                <p className="text-xs text-emerald-700">{voucherMsg}</p>
              )}
              {voucherError && (
                <p className="text-xs text-red-600">{voucherError}</p>
              )}
            </div>

            <hr className="border-t-black/10" />
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-black/60">Tạm tính</span>
                <span>{formatVND(totalPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-black/60">Giảm giá sản phẩm</span>
                <span className="text-red-600">
                  -{formatVND(Math.max(0, totalPrice - adjustedTotalPrice))}
                </span>
              </div>
              {voucherDiscount > 0 && (
                <div className="flex justify-between">
                  <span className="text-black/60">
                    Voucher ({selectedVoucherCode})
                  </span>
                  <span className="text-emerald-700">
                    -{formatVND(voucherDiscount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-black/60">Phí vận chuyển</span>
                <span>Miễn phí</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-black/10">
                <span>Tổng cộng</span>
                <span>{formatVND(finalPayable)}</span>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-black h-12 text-base font-medium"
            >
              {submitting ? "Đang tạo đơn hàng..." : "Xác nhận đặt hàng"}
            </Button>
          </div>
        </form>
      )}
    </main>
  );
}
