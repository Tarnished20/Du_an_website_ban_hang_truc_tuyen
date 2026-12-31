"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn, formatVND, isValidVnPhone } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";
import ProfileExtras from "@/components/profile/ProfileExtras";

interface OrderItemRecord {
  id: number;
  productId: number;
  productTitle: string;
  productImage: string;
  colorName: string;
  size: string;
  unitPrice: number;
  discountPercentage: number;
  quantity: number;
}

interface OrderRecord {
  id: number;
  orderCode: string;
  trackingCode?: string | null;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  totalAmount: number;
  voucherCode?: string | null;
  voucherDiscount?: number;
  paymentMethod: "COD" | "VNPAY";
  paymentStatus: "UNPAID" | "PAID" | "FAILED" | "REFUNDED";
  status: "PENDING" | "CONFIRMED" | "SHIPPING" | "DELIVERED" | "CANCELLED";
  createdAt: string;
  updatedAt?: string;
  items: OrderItemRecord[];
}

interface ReturnRequestRecord {
  id: number;
  orderId: number;
  orderItemId: number;
  productTitle: string;
  colorName: string;
  size: string;
  type: "RETURN" | "EXCHANGE";
  reason: string;
  description: string;
  imageUrl?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
  adminNote?: string | null;
  createdAt: string;
  order?: { orderCode: string; trackingCode?: string | null };
}

const ORDER_STATUS_VI: Record<OrderRecord["status"], string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đang chuẩn bị hàng",
  SHIPPING: "Đang giao hàng",
  DELIVERED: "Đã giao thành công",
  CANCELLED: "Đã hủy",
};

const PAYMENT_STATUS_VI: Record<OrderRecord["paymentStatus"], string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  REFUNDED: "Đã hoàn tiền",
};

const RETURN_STATUS_VI: Record<ReturnRequestRecord["status"], string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã chấp nhận",
  REJECTED: "Từ chối",
  COMPLETED: "Hoàn tất",
};

export default function ProfilePage() {
  const { user, loading, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveError, setSaveError] = useState("");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [returns, setReturns] = useState<ReturnRequestRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [simulatingId, setSimulatingId] = useState<number | null>(null);

  // Modal Yêu cầu Hoàn / Đổi hàng
  const [returnModalOrder, setReturnModalOrder] = useState<OrderRecord | null>(
    null,
  );
  const [selectedOrderItemId, setSelectedOrderItemId] = useState<number>(0);
  const [returnType, setReturnType] = useState<"RETURN" | "EXCHANGE">("EXCHANGE");
  const [returnReason, setReturnReason] = useState("Không vừa kích cỡ (Size)");
  const [returnDesc, setReturnDesc] = useState("");
  const [returnImageUrl, setReturnImageUrl] = useState("");
  const [returnUploading, setReturnUploading] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [returnSubmitting, setReturnSubmitting] = useState(false);
  const [returnError, setReturnError] = useState("");
  const [returnSuccess, setReturnSuccess] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [loading, user, router]);

  const loadOrdersAndReturns = useCallback(() => {
    if (!user) return;
    Promise.all([
      apiFetch<OrderRecord[]>("/orders/my"),
      apiFetch<ReturnRequestRecord[]>("/returns/my"),
    ])
      .then(([ordersRes, returnsRes]) => {
        setOrders(ordersRes);
        setReturns(returnsRes);
      })
      .catch(() => {
        setOrders([]);
        setReturns([]);
      })
      .finally(() => setOrdersLoading(false));
  }, [user]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setAddress(user.address || "");
      loadOrdersAndReturns();
    }
  }, [user, loadOrdersAndReturns]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg("");
    setSaveError("");
    if (phone.trim() && !isValidVnPhone(phone)) {
      setSaveError(
        "Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678 hoặc +84912345678).",
      );
      return;
    }

    setSaving(true);
    try {
      await apiFetch("/users/profile", {
        method: "PATCH",
        body: JSON.stringify({ name, phone: phone.trim(), address }),
      });
      await refreshUser();
      setSaveMsg("Đã cập nhật thông tin tài khoản.");
    } catch (err: any) {
      setSaveError(err?.message || "Cập nhật thất bại.");
    } finally {
      setSaving(false);
    }
  };

  const handleSimulatePayment = async (orderId: number) => {
    setSimulatingId(orderId);
    try {
      const res = await apiFetch<{ order: OrderRecord }>(
        `/orders/${orderId}/simulate-payment`,
        { method: "POST" },
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o)),
      );
    } catch (err: any) {
      alert(err?.message || "Không thể giả lập thanh toán");
    } finally {
      setSimulatingId(null);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm("Bạn có chắc muốn hủy đơn hàng này? Tồn kho và voucher sẽ được hoàn lại.")) {
      return;
    }
    setCancellingId(orderId);
    try {
      const updated = await apiFetch<OrderRecord>(
        `/orders/${orderId}/cancel`,
        { method: "PATCH" },
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } catch (err: any) {
      alert(err?.message || "Không thể hủy đơn hàng");
    } finally {
      setCancellingId(null);
    }
  };

  const isWithinReturnWindow = (order: OrderRecord) => {
    if (order.status !== "DELIVERED") return false;
    const refDate = order.updatedAt || order.createdAt;
    const days =
      (Date.now() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24);
    return days <= 7;
  };

  const handleUploadEvidence = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReturnUploading(true);
    setReturnError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch<{ url: string }>("/upload/return-evidence", {
        method: "POST",
        body: formData,
      });
      setReturnImageUrl(res.url);
    } catch (err: any) {
      setReturnError(err?.message || "Không thể tải ảnh minh họa lên Cloudinary");
    } finally {
      setReturnUploading(false);
    }
  };

  const openReturnModal = (order: OrderRecord) => {
    setReturnModalOrder(order);
    setSelectedOrderItemId(order.items[0]?.id ?? 0);
    setReturnType("EXCHANGE");
    setReturnReason("Không vừa kích cỡ (Size)");
    setReturnDesc("");
    setReturnImageUrl("");
    setReturnError("");
    setReturnSuccess("");
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnModalOrder) return;
    const item = returnModalOrder.items.find(
      (i) => i.id === selectedOrderItemId,
    );
    if (!item) {
      setReturnError("Vui lòng chọn sản phẩm cần hoàn/đổi");
      return;
    }

    setReturnSubmitting(true);
    setReturnError("");
    try {
      await apiFetch("/returns", {
        method: "POST",
        body: JSON.stringify({
          orderId: returnModalOrder.id,
          orderItemId: item.id,
          productTitle: item.productTitle,
          colorName: item.colorName,
          size: item.size,
          type: returnType,
          reason: returnReason,
          description: returnDesc,
          imageUrl: returnImageUrl || undefined,
        }),
      });
      setReturnSuccess(
        "Đã gửi yêu cầu Hoàn / Đổi hàng thành công! Bộ phận CSKH sẽ phản hồi sớm.",
      );
      loadOrdersAndReturns();
      setTimeout(() => setReturnModalOrder(null), 1200);
    } catch (err: any) {
      setReturnError(err?.message || "Không thể gửi yêu cầu hoàn/đổi");
    } finally {
      setReturnSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <main className="max-w-frame mx-auto px-4 py-16 text-center text-black/60">
        Đang tải thông tin tài khoản...
      </main>
    );
  }

  return (
    <main className="max-w-frame mx-auto px-4 xl:px-0 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className={cn([
              integralCF.className,
              "text-2xl sm:text-4xl uppercase",
            ])}
          >
            Tài khoản của tôi
          </h1>
          <p className="text-sm text-black/60 mt-1">
            Xin chào, <strong>{user.name}</strong> ({user.email})
          </p>
        </div>
        <div className="flex items-center gap-3">
          {(user.role === "ADMIN" || user.role === "STAFF") && (
            <Button asChild className="rounded-full bg-black">
              <Link href="/admin">
                {user.role === "ADMIN"
                  ? "Vào trang Quản trị"
                  : "Vào trang Bán hàng"}
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="rounded-full border-black/20"
          >
            Đăng xuất
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 border border-black/10 rounded-[20px] p-6 h-fit">
          <h2 className="text-xl font-bold mb-4">Thông tin cá nhân</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Họ và tên
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Số điện thoại (Việt Nam)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678 hoặc +84912345678"
                className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Địa chỉ</label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm"
              />
            </div>
            {saveMsg && (
              <p className="text-xs text-green-700 bg-green-50 px-3 py-2 rounded-lg">
                {saveMsg}
              </p>
            )}
            {saveError && (
              <p className="text-xs text-red-700 bg-red-50 px-3 py-2 rounded-lg">
                {saveError}
              </p>
            )}
            <Button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-black"
            >
              {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </form>
        </section>

        <div className="lg:col-span-8 space-y-6">
          <section className="border border-black/10 rounded-[20px] p-6">
            <h2 className="text-xl font-bold mb-4">Lịch sử đơn hàng</h2>
            {ordersLoading ? (
              <p className="text-sm text-black/60">Đang tải đơn hàng...</p>
            ) : orders.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-black/60 mb-4">Bạn chưa có đơn hàng nào.</p>
                <Button asChild className="rounded-full bg-black">
                  <Link href="/shop">Mua sắm ngay</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-black/10 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
                      <div>
                        <span className="font-bold text-sm">
                          Mã đơn: {order.orderCode}
                        </span>
                        {order.trackingCode && (
                          <p className="text-xs text-blue-700 font-medium">
                            Mã vận đơn: {order.trackingCode}
                          </p>
                        )}
                        <p className="text-xs text-black/60">
                          Ngày đặt:{" "}
                          {new Date(order.createdAt).toLocaleString("vi-VN")}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-3 py-1 rounded-full bg-[#F0F0F0] font-medium">
                          {ORDER_STATUS_VI[order.status]}
                        </span>
                        <span
                          className={cn(
                            "px-3 py-1 rounded-full font-medium",
                            order.paymentStatus === "PAID"
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-800",
                          )}
                        >
                          {order.paymentMethod} •{" "}
                          {PAYMENT_STATUS_VI[order.paymentStatus]}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-sm"
                        >
                          <div>
                            <span className="font-medium">
                              {item.productTitle}
                            </span>{" "}
                            <span className="text-black/60">
                              (Size {item.size} / {item.colorName}) ×{" "}
                              {item.quantity}
                            </span>
                          </div>
                          <span className="font-medium">
                            {formatVND(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/10">
                      <div className="text-sm">
                        Tổng thanh toán:{" "}
                        <strong className="text-base">
                          {formatVND(order.totalAmount)}
                        </strong>
                        {order.voucherCode && (
                          <span className="ml-2 text-xs text-emerald-700">
                            (Đã áp mã {order.voucherCode})
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {order.paymentMethod === "VNPAY" &&
                          order.paymentStatus !== "PAID" &&
                          order.status !== "CANCELLED" && (
                            <Button
                              size="sm"
                              onClick={() => handleSimulatePayment(order.id)}
                              disabled={simulatingId === order.id}
                              className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              {simulatingId === order.id
                                ? "Đang xử lý..."
                                : "Giả lập thanh toán thành công"}
                            </Button>
                          )}
                        {order.status === "PENDING" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCancelOrder(order.id)}
                            disabled={cancellingId === order.id}
                            className="rounded-full border-red-300 text-red-600 hover:bg-red-50 text-xs"
                          >
                            {cancellingId === order.id
                              ? "Đang hủy..."
                              : "Hủy đơn hàng"}
                          </Button>
                        )}
                        {isWithinReturnWindow(order) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openReturnModal(order)}
                            className="rounded-full border-black/20 text-xs"
                          >
                            Yêu cầu Hoàn / Đổi hàng
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {returns.length > 0 && (
            <section className="border border-black/10 rounded-[20px] p-6 space-y-3">
              <h2 className="text-xl font-bold">
                Yêu cầu Hoàn / Đổi hàng của tôi
              </h2>
              <div className="space-y-3">
                {returns.map((r) => (
                  <div
                    key={r.id}
                    className="border border-black/10 rounded-xl p-4 text-sm space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        {r.type === "EXCHANGE" ? "Đổi hàng" : "Hoàn hàng"} • Đơn{" "}
                        {r.order?.orderCode}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F0F0F0] text-xs font-semibold">
                        {RETURN_STATUS_VI[r.status]}
                      </span>
                    </div>
                    <p className="text-xs text-black/70">
                      Sản phẩm: <strong>{r.productTitle}</strong> (Size {r.size}{" "}
                      • {r.colorName})
                    </p>
                    <p className="text-xs text-black/70">Lý do: {r.reason}</p>
                    <p className="text-xs text-black/60">{r.description}</p>
                    {r.adminNote && (
                      <p className="text-xs bg-emerald-50 text-emerald-800 px-3 py-2 rounded-lg">
                        Phản hồi CSKH: {r.adminNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Modal gửi yêu cầu Hoàn / Đổi hàng */}
      {returnModalOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                Yêu cầu Hoàn / Đổi hàng ({returnModalOrder.orderCode})
              </h3>
              <button
                type="button"
                onClick={() => setReturnModalOrder(null)}
                className="text-xl font-bold px-2"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmitReturn} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Chọn sản phẩm đã mua trong đơn
                </label>
                <select
                  value={selectedOrderItemId}
                  onChange={(e) =>
                    setSelectedOrderItemId(Number(e.target.value))
                  }
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm bg-white"
                >
                  {returnModalOrder.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.productTitle} — Size {item.size} / {item.colorName}{" "}
                      (×{item.quantity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Loại yêu cầu
                </label>
                <select
                  value={returnType}
                  onChange={(e) =>
                    setReturnType(e.target.value as "RETURN" | "EXCHANGE")
                  }
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm bg-white"
                >
                  <option value="EXCHANGE">Đổi hàng (đổi size / màu)</option>
                  <option value="RETURN">Hoàn hàng & Hoàn tiền</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Lý do</label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm bg-white"
                >
                  <option value="Không vừa kích cỡ (Size)">
                    Không vừa kích cỡ (Size)
                  </option>
                  <option value="Sản phẩm bị lỗi / rách / bẩn">
                    Sản phẩm bị lỗi / rách / bẩn
                  </option>
                  <option value="Giao sai mẫu / sai màu">
                    Giao sai mẫu / sai màu
                  </option>
                  <option value="Lý do khác">Lý do khác</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Mô tả chi tiết (tối thiểu 10 ký tự)
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={returnDesc}
                  onChange={(e) => setReturnDesc(e.target.value)}
                  placeholder="Mô tả rõ tình trạng sản phẩm hoặc size muốn đổi..."
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Ảnh minh họa (tải lên Cloudinary hoặc để trống)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadEvidence}
                  className="block w-full text-xs mb-2 file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:bg-black file:text-white cursor-pointer"
                />
                {returnUploading && (
                  <p className="text-xs text-blue-600 mb-1">
                    Đang tải ảnh minh họa lên Cloudinary...
                  </p>
                )}
                {returnImageUrl && (
                  <p className="text-xs text-emerald-700 mb-1">
                    ✓ Đã tải ảnh thành công
                  </p>
                )}
              </div>

              {returnError && (
                <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                  {returnError}
                </p>
              )}
              {returnSuccess && (
                <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
                  {returnSuccess}
                </p>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={returnSubmitting}
                  className="flex-1 rounded-full bg-black"
                >
                  {returnSubmitting ? "Đang gửi..." : "Gửi yêu cầu"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReturnModalOrder(null)}
                  className="rounded-full"
                >
                  Hủy
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ProfileExtras />
    </main>
  );
}
