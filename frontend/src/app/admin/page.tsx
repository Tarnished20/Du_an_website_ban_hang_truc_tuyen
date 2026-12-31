"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import { API_BASE_URL, apiFetch, getAuthToken } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn, formatVND } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";

type TabKey =
  | "dashboard"
  | "products"
  | "orders"
  | "vouchers"
  | "returns"
  | "users"
  | "chatbot"
  | "audit";

interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  _count?: { products: number };
}

interface VariantRow {
  colorName: string;
  colorCode: string;
  size: string;
  stock: number;
}

interface ProductItem {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  price: number;
  discountPercentage: number;
  dressStyle: "CASUAL" | "FORMAL" | "PARTY" | "GYM";
  isNewArrival: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  srcUrl: string;
  gallery: string[];
  material?: string | null;
  careInstructions?: string | null;
  fitType?: string | null;
  pattern?: string | null;
  categoryId: number;
  category?: { name: string };
  variants?: VariantRow[];
}

interface OrderLineItem {
  id: number;
  productTitle: string;
  colorName: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

interface OrderItem {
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
  user?: { name: string; email: string };
  items?: OrderLineItem[];
}

interface VoucherItem {
  id: number;
  code: string;
  description?: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  isFirstOrderOnly: boolean;
  isActive: boolean;
}

interface ReturnRequestItem {
  id: number;
  orderId: number;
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
  order?: { orderCode: string; trackingCode?: string | null; totalAmount: number };
  user?: { name: string; email: string; phone?: string | null };
}

interface UserItem {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: "USER" | "STAFF" | "ADMIN";
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
}

interface ChatLogItem {
  id: number;
  userMessage: string;
  botReply: string;
  modelUsed: string;
  toolsCalled: string[];
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  createdAt: string;
}

interface ChatLogsStats {
  todayCalls: number;
  monthCalls: number;
  totalCalls: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  logs: ChatLogItem[];
}

interface AuditLogItem {
  id: number;
  actorEmail?: string | null;
  actorRole?: "USER" | "STAFF" | "ADMIN" | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
  createdAt: string;
  actor?: { name: string; email: string; role: string } | null;
}

interface StatsData {
  totalRevenue: number;
  todayRevenue: number;
  monthRevenue: number;
  totalOrders: number;
  todayOrders: number;
  pendingOrders: number;
  totalProducts: number;
  totalUsers: number;
  revenueChart: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  orderStatusBreakdown: Array<{
    status: OrderItem["status"];
    count: number;
    totalAmount: number;
  }>;
  lowStockVariants: Array<{
    id: number;
    colorName: string;
    size: string;
    stock: number;
    product: { id: number; title: string; srcUrl: string };
  }>;
  failedOrUnpaidVnpayOrders: Array<{
    id: number;
    orderCode: string;
    recipientName: string;
    totalAmount: number;
    paymentStatus: string;
    createdAt: string;
  }>;
  recentOrders: OrderItem[];
}

const COLOR_PRESETS = [
  { colorName: "Nâu", colorCode: "bg-[#4F4631]" },
  { colorName: "Xanh rêu", colorCode: "bg-[#314F4A]" },
  { colorName: "Xanh navy", colorCode: "bg-[#31344F]" },
  { colorName: "Đen", colorCode: "bg-black" },
  { colorName: "Trắng", colorCode: "bg-white" },
];

const DEFAULT_VARIANTS: VariantRow[] = [
  { colorName: "Nâu", colorCode: "bg-[#4F4631]", size: "S", stock: 20 },
  { colorName: "Nâu", colorCode: "bg-[#4F4631]", size: "M", stock: 20 },
  { colorName: "Nâu", colorCode: "bg-[#4F4631]", size: "L", stock: 20 },
  { colorName: "Nâu", colorCode: "bg-[#4F4631]", size: "XL", stock: 20 },
];

const ORDER_STATUS_LABELS: Record<OrderItem["status"], string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đang chuẩn bị hàng",
  SHIPPING: "Đang giao",
  DELIVERED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

const ORDER_STATUS_COLORS: Record<OrderItem["status"], string> = {
  PENDING: "bg-amber-500",
  CONFIRMED: "bg-blue-500",
  SHIPPING: "bg-indigo-500",
  DELIVERED: "bg-emerald-600",
  CANCELLED: "bg-red-500",
};

const PAYMENT_STATUS_LABELS: Record<OrderItem["paymentStatus"], string> = {
  UNPAID: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Lỗi giao dịch",
  REFUNDED: "Đã hoàn tiền",
};

const RETURN_STATUS_LABELS: Record<ReturnRequestItem["status"], string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Chấp nhận đổi/hoàn",
  REJECTED: "Từ chối",
  COMPLETED: "Hoàn tất",
};

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<TabKey>("dashboard");
  const [stats, setStats] = useState<StatsData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [returns, setReturns] = useState<ReturnRequestItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [chatStats, setChatStats] = useState<ChatLogsStats | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>("ALL");
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const [catName, setCatName] = useState("");

  // Form sản phẩm & thông số động
  const [editingId, setEditingId] = useState<number | null>(null);
  const [prodForm, setProdForm] = useState({
    title: "",
    description: "",
    price: 290000,
    discountPercentage: 0,
    dressStyle: "CASUAL" as "CASUAL" | "FORMAL" | "PARTY" | "GYM",
    isNewArrival: true,
    isBestSeller: false,
    isActive: true,
    srcUrl: "",
    gallery: [] as string[],
    material: "100% Cotton",
    careInstructions: "Giặt máy nước lạnh/ấm nhẹ, sấy nhẹ",
    fitType: "Dáng suông cổ điển (Classic Fit)",
    pattern: "Trơn",
    categoryId: 1,
  });
  const [variants, setVariants] = useState<VariantRow[]>(DEFAULT_VARIANTS);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Form tạo Voucher
  const [voucherForm, setVoucherForm] = useState({
    code: "",
    description: "",
    discountType: "FIXED" as "PERCENTAGE" | "FIXED",
    discountValue: 50000,
    minOrderAmount: 0,
    isFirstOrderOnly: false,
  });

  // Note phản hồi Hoàn/Đổi hàng
  const [returnNotes, setReturnNotes] = useState<Record<number, string>>({});

  const isAdmin = user?.role === "ADMIN";
  const isStaffOrAdmin = user?.role === "ADMIN" || user?.role === "STAFF";

  const loadAll = useCallback(async () => {
    if (!user || !isStaffOrAdmin) return;
    setErrorMsg("");
    try {
      const [
        statsRes,
        catsRes,
        prodsRes,
        ordersRes,
        vouchersRes,
        returnsRes,
        chatRes,
      ] = await Promise.all([
        apiFetch<StatsData>("/orders/admin/stats"),
        apiFetch<CategoryItem[]>("/categories"),
        apiFetch<{ items: ProductItem[] }>(
          "/products?limit=50&includeInactive=true",
        ),
        apiFetch<OrderItem[]>("/orders"),
        apiFetch<VoucherItem[]>("/vouchers"),
        apiFetch<ReturnRequestItem[]>("/returns"),
        apiFetch<ChatLogsStats>("/chat/logs"),
      ]);

      setStats(statsRes);
      setCategories(catsRes);
      setProducts(prodsRes.items || []);
      setOrders(ordersRes);
      setVouchers(vouchersRes);
      setReturns(returnsRes);
      setChatStats(chatRes);

      if (catsRes.length > 0 && !editingId) {
        setProdForm((p) => ({ ...p, categoryId: catsRes[0].id }));
      }

      if (user.role === "ADMIN") {
        const [usersRes, logsRes] = await Promise.all([
          apiFetch<UserItem[]>("/users"),
          apiFetch<AuditLogItem[]>("/audit-logs?limit=100"),
        ]);
        setUsers(usersRes);
        setAuditLogs(logsRes);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể tải dữ liệu quản trị");
    }
  }, [user, isStaffOrAdmin, editingId]);

  useEffect(() => {
    if (isStaffOrAdmin) {
      loadAll();
    }
  }, [isStaffOrAdmin, loadAll]);

  const handleUploadImages = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    setErrorMsg("");
    setInfoMsg("");
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append("files", f));
      const uploaded = await apiFetch<Array<{ url: string }>>(
        "/upload/images",
        {
          method: "POST",
          body: formData,
        },
      );
      const urls = uploaded.map((u) => u.url);
      setProdForm((prev) => {
        const mergedGallery = Array.from(new Set([...prev.gallery, ...urls]));
        return {
          ...prev,
          srcUrl: prev.srcUrl || urls[0] || "",
          gallery: mergedGallery,
        };
      });
      setInfoMsg(`Đã tải ${urls.length} ảnh lên Cloudinary thành công!`);
    } catch (err: any) {
      setErrorMsg(err?.message || "Tải ảnh lên Cloudinary thất bại");
    } finally {
      setUploadingImg(false);
    }
  };

  const resetProductForm = () => {
    setEditingId(null);
    setProdForm({
      title: "",
      description: "",
      price: 290000,
      discountPercentage: 0,
      dressStyle: "CASUAL",
      isNewArrival: true,
      isBestSeller: false,
      isActive: true,
      srcUrl: "",
      gallery: [],
      material: "100% Cotton",
      careInstructions: "Giặt máy nước lạnh/ấm nhẹ, sấy nhẹ",
      fitType: "Dáng suông cổ điển (Classic Fit)",
      pattern: "Trơn",
      categoryId: categories[0]?.id ?? 1,
    });
    setVariants(DEFAULT_VARIANTS);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    const mainImage = prodForm.srcUrl || prodForm.gallery[0];
    if (!mainImage) {
      setErrorMsg("Vui lòng tải lên ít nhất 1 ảnh sản phẩm lên Cloudinary.");
      return;
    }

    try {
      const payload = {
        ...prodForm,
        srcUrl: mainImage,
        gallery:
          prodForm.gallery.length > 0 ? prodForm.gallery : [mainImage],
        price: Number(prodForm.price),
        discountPercentage: Number(prodForm.discountPercentage),
        categoryId: Number(prodForm.categoryId),
        variants: variants.map((v) => ({
          colorName: v.colorName,
          colorCode: v.colorCode,
          size: v.size,
          stock: Number(v.stock),
        })),
      };

      if (editingId) {
        await apiFetch(`/products/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setInfoMsg("Đã cập nhật sản phẩm và tồn kho!");
      } else {
        await apiFetch("/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setInfoMsg("Đã thêm sản phẩm mới!");
      }

      resetProductForm();
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Lưu sản phẩm thất bại");
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!confirm("Bạn có chắc muốn xóa sản phẩm này?")) return;
    try {
      await apiFetch(`/products/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể xóa sản phẩm");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setErrorMsg("");
    try {
      await apiFetch("/categories", {
        method: "POST",
        body: JSON.stringify({ name: catName }),
      });
      setCatName("");
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể thêm danh mục");
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: number,
    status: OrderItem["status"],
  ) => {
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Cập nhật trạng thái đơn thất bại");
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    try {
      await apiFetch("/vouchers", {
        method: "POST",
        body: JSON.stringify({
          ...voucherForm,
          discountValue: Number(voucherForm.discountValue),
          minOrderAmount: Number(voucherForm.minOrderAmount),
        }),
      });
      setVoucherForm({
        code: "",
        description: "",
        discountType: "FIXED",
        discountValue: 50000,
        minOrderAmount: 0,
        isFirstOrderOnly: false,
      });
      setInfoMsg("Đã tạo voucher mới thành công!");
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể tạo voucher");
    }
  };

  const handleToggleVoucher = async (v: VoucherItem) => {
    try {
      await apiFetch(`/vouchers/${v.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !v.isActive }),
      });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể cập nhật voucher");
    }
  };

  const handleDeleteVoucher = async (id: number) => {
    if (!confirm("Xóa voucher này?")) return;
    try {
      await apiFetch(`/vouchers/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể xóa voucher");
    }
  };

  const handleUpdateReturnStatus = async (
    id: number,
    status: ReturnRequestItem["status"],
  ) => {
    try {
      await apiFetch(`/returns/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          adminNote: returnNotes[id] ?? undefined,
        }),
      });
      setInfoMsg("Đã cập nhật yêu cầu Hoàn / Đổi hàng!");
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể cập nhật yêu cầu hoàn/đổi");
    }
  };

  const handleChangeRole = async (u: UserItem, role: UserItem["role"]) => {
    try {
      await apiFetch(`/users/${u.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Đổi quyền thất bại");
    }
  };

  const handleToggleLock = async (u: UserItem) => {
    try {
      await apiFetch(`/users/${u.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể cập nhật trạng thái tài khoản");
    }
  };

  const filteredOrders = useMemo(() => {
    if (orderFilter === "ALL") return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const maxChartRevenue = useMemo(() => {
    if (!stats?.revenueChart?.length) return 1;
    return Math.max(1, ...stats.revenueChart.map((d) => d.revenue));
  }, [stats]);

  const maxStatusCount = useMemo(() => {
    if (!stats?.orderStatusBreakdown?.length) return 1;
    return Math.max(1, ...stats.orderStatusBreakdown.map((s) => s.count));
  }, [stats]);

  if (authLoading) {
    return (
      <main className="max-w-frame mx-auto px-4 py-16 text-center text-black/60">
        Đang kiểm tra quyền truy cập...
      </main>
    );
  }

  if (!user || !isStaffOrAdmin) {
    return (
      <main className="max-w-frame mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">
          Khu vực dành cho Quản trị viên & Nhân viên
        </h1>
        <p className="text-sm text-black/60">
          Vui lòng đăng nhập bằng tài khoản ADMIN (admin@shopco.vn / Admin@123)
          hoặc STAFF (staff@shopco.vn / Staff@123).
        </p>
        <Button asChild className="rounded-full bg-black px-6">
          <Link href="/login">Đăng nhập ngay</Link>
        </Button>
      </main>
    );
  }

  const handleExportOrdersCsv = async () => {
    setErrorMsg("");
    setInfoMsg("");
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/orders/export`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error(`Không thể xuất CSV (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `shopco-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setInfoMsg("Đã xuất danh sách đơn hàng ra file CSV.");
    } catch (err: any) {
      setErrorMsg(err?.message || "Xuất CSV thất bại");
    }
  };

  const tabs: Array<[TabKey, string]> = [
    ["dashboard", "Tổng quan kinh doanh"],
    ["products", `Sản phẩm & Kho (${products.length})`],
    ["orders", `Đơn hàng (${orders.length})`],
    ["vouchers", `Voucher (${vouchers.length})`],
    ["returns", `Hoàn / Đổi hàng (${returns.length})`],
    ...(isAdmin
      ? ([["users", `Khách hàng (${users.length})`]] as Array<[TabKey, string]>)
      : []),
    ["chatbot", "Giám sát AI Chatbot"],
    ...(isAdmin
      ? ([["audit", `Nhật ký (${auditLogs.length})`]] as Array<[TabKey, string]>)
      : []),
  ];

  return (
    <main className="max-w-frame mx-auto px-4 xl:px-0 py-10 pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1
              className={cn([
                integralCF.className,
                "text-2xl sm:text-4xl uppercase",
              ])}
            >
              {isAdmin ? "Bảng điều khiển Quản trị" : "Không gian Nhân viên"}
            </h1>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black text-white">
              {user.role}
            </span>
          </div>
          <p className="text-sm text-black/60 mt-1">
            {isAdmin
              ? "Toàn quyền quản lý kinh doanh, kho hàng, voucher, đơn hàng, hoàn/đổi, khách hàng và AI Chatbot."
              : "Quyền nhân viên bán hàng: Quản lý sản phẩm/kho, xử lý đơn hàng, duyệt hoàn/đổi hàng và giám sát AI Chatbot."}
          </p>
        </div>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/">Xem trang cửa hàng</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-black/10 pb-3">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium transition-colors",
              tab === key
                ? "bg-black text-white"
                : "bg-[#F0F0F0] text-black hover:bg-black/10",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-xl">
          {errorMsg}
        </div>
      )}
      {infoMsg && (
        <div className="bg-green-50 text-green-700 text-sm px-4 py-3 rounded-xl">
          {infoMsg}
        </div>
      )}

      {/* TAB 1: TỔNG QUAN KINH DOANH */}
      {tab === "dashboard" && stats && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-black/10 rounded-2xl p-5">
              <p className="text-xs text-black/60 uppercase">
                Doanh thu hôm nay / tháng này
              </p>
              <p className="text-xl font-bold mt-1">
                {formatVND(stats.todayRevenue)}
              </p>
              <p className="text-xs text-black/60 mt-1">
                Tháng này: <strong>{formatVND(stats.monthRevenue)}</strong>
              </p>
            </div>
            <div className="border border-black/10 rounded-2xl p-5">
              <p className="text-xs text-black/60 uppercase">Đơn hàng mới</p>
              <p className="text-2xl font-bold mt-1">{stats.todayOrders}</p>
              <p className="text-xs text-black/60 mt-1">
                Tổng tích lũy: <strong>{stats.totalOrders}</strong> đơn
              </p>
            </div>
            <div className="border border-black/10 rounded-2xl p-5">
              <p className="text-xs text-black/60 uppercase">
                Đơn đang chờ xử lý
              </p>
              <p className="text-2xl font-bold mt-1 text-amber-700">
                {stats.pendingOrders}
              </p>
              <p className="text-xs text-black/60 mt-1">
                Tổng doanh thu: <strong>{formatVND(stats.totalRevenue)}</strong>
              </p>
            </div>
            <div className="border border-black/10 rounded-2xl p-5">
              <p className="text-xs text-black/60 uppercase">
                Tổng khách hàng
              </p>
              <p className="text-2xl font-bold mt-1">{stats.totalUsers}</p>
              <p className="text-xs text-black/60 mt-1">
                Sản phẩm đang bán: <strong>{stats.totalProducts}</strong>
              </p>
            </div>
          </div>

          {/* 2 KHU VỰC BIỂU ĐỒ */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Biểu đồ 1: Doanh thu 14 ngày */}
            <div className="lg:col-span-7 border border-black/10 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">
                  Biểu đồ Doanh thu 14 ngày gần nhất
                </h2>
                <span className="text-xs text-black/50">Đơn vị: VNĐ</span>
              </div>
              <div className="h-52 flex items-end gap-2 pt-6">
                {stats.revenueChart.map((d) => {
                  const heightPct =
                    d.revenue > 0
                      ? Math.max(12, Math.round((d.revenue / maxChartRevenue) * 100))
                      : 6;
                  return (
                    <div
                      key={d.date}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group relative"
                    >
                      <div className="hidden group-hover:block absolute -top-8 bg-black text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10">
                        {d.label}: {formatVND(d.revenue)} ({d.orders} đơn)
                      </div>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={cn(
                            "w-full rounded-t-md transition-all",
                            d.revenue > 0
                              ? "bg-black group-hover:bg-black/75"
                              : "bg-black/10",
                          )}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-black/60 shrink-0">
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Biểu đồ 2: Phân bố đơn hàng theo trạng thái */}
            <div className="lg:col-span-5 border border-black/10 rounded-2xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">
                  Biểu đồ Đơn hàng theo Trạng thái
                </h2>
                <span className="text-xs text-black/50">
                  {stats.totalOrders} đơn
                </span>
              </div>
              <div className="space-y-3 my-auto">
                {stats.orderStatusBreakdown.map((item) => {
                  const widthPct =
                    item.count > 0
                      ? Math.max(8, Math.round((item.count / maxStatusCount) * 100))
                      : 0;
                  return (
                    <div key={item.status} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">
                          {ORDER_STATUS_LABELS[item.status]}
                        </span>
                        <span className="text-black/70">
                          <strong>{item.count}</strong> đơn •{" "}
                          {formatVND(item.totalAmount)}
                        </span>
                      </div>
                      <div className="w-full h-3 bg-[#F0F0F0] rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            ORDER_STATUS_COLORS[item.status],
                          )}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Cảnh báo nhanh */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-black/10 rounded-2xl p-5">
              <h2 className="font-bold text-lg mb-3 text-red-700">
                Cảnh báo sắp hết hàng (Tồn kho &lt; 5)
              </h2>
              {stats.lowStockVariants.length === 0 ? (
                <p className="text-sm text-black/60">
                  Tất cả biến thể đều đang có tồn kho an toàn.
                </p>
              ) : (
                <div className="space-y-2 text-sm">
                  {stats.lowStockVariants.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between border-b border-black/5 py-2"
                    >
                      <span>
                        <strong>{v.product.title}</strong> ({v.colorName} - Size{" "}
                        {v.size})
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                        Còn {v.stock}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-black/10 rounded-2xl p-5">
              <h2 className="font-bold text-lg mb-3 text-amber-700">
                Đơn VNPay chưa thanh toán / lỗi giao dịch
              </h2>
              {stats.failedOrUnpaidVnpayOrders.length === 0 ? (
                <p className="text-sm text-black/60">
                  Không có đơn VNPay lỗi hoặc chờ xác nhận.
                </p>
              ) : (
                <div className="space-y-2 text-sm">
                  {stats.failedOrUnpaidVnpayOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between border-b border-black/5 py-2"
                    >
                      <div>
                        <p className="font-medium">{o.orderCode}</p>
                        <p className="text-xs text-black/50">
                          {o.recipientName} • {formatVND(o.totalAmount)}
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                        {PAYMENT_STATUS_LABELS[
                          o.paymentStatus as OrderItem["paymentStatus"]
                        ] || o.paymentStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: QUẢN LÝ SẢN PHẨM & KHO HÀNG */}
      {tab === "products" && (
        <section className="space-y-6">
          <div className="border border-black/10 rounded-2xl p-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold">Danh mục nhanh:</span>
            {categories.map((c) => (
              <span
                key={c.id}
                className="px-3 py-1 rounded-full bg-[#F0F0F0] text-xs font-medium"
              >
                {c.name} ({c._count?.products ?? 0})
              </span>
            ))}
            <form
              onSubmit={handleCreateCategory}
              className="flex items-center gap-2 ml-auto"
            >
              <input
                type="text"
                placeholder="Thêm danh mục mới..."
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="rounded-full border border-black/15 px-3 py-1.5 text-xs"
              />
              <Button type="submit" size="sm" className="rounded-full bg-black">
                Thêm
              </Button>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-5 border border-black/10 rounded-2xl p-5 space-y-3"
            >
              <h2 className="text-lg font-bold">
                {editingId ? "Cập nhật sản phẩm & kho" : "Thêm sản phẩm mới"}
              </h2>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Tên sản phẩm
                </label>
                <input
                  type="text"
                  required
                  value={prodForm.title}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, title: e.target.value })
                  }
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Giá bán (VNĐ)
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={1000}
                    value={prodForm.price}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        price: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Giảm giá (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={prodForm.discountPercentage}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        discountPercentage: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Danh mục
                  </label>
                  <select
                    value={prodForm.categoryId}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        categoryId: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Phong cách
                  </label>
                  <select
                    value={prodForm.dressStyle}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        dressStyle: e.target.value as any,
                      })
                    }
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm bg-white"
                  >
                    <option value="CASUAL">Thường ngày</option>
                    <option value="FORMAL">Trang trọng</option>
                    <option value="PARTY">Dự tiệc</option>
                    <option value="GYM">Thể thao</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Tải ảnh sản phẩm lên Cloudinary (chọn 1 hoặc nhiều ảnh)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadImages}
                  className="block w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-black file:text-white file:text-xs cursor-pointer"
                />
                {uploadingImg && (
                  <p className="text-xs text-blue-600 mt-1">
                    Đang tải ảnh lên Cloudinary...
                  </p>
                )}
                {prodForm.gallery.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {prodForm.gallery.map((url) => {
                      const isMain = prodForm.srcUrl === url;
                      return (
                        <div
                          key={url}
                          className={cn(
                            "relative w-16 h-16 rounded-lg overflow-hidden border-2",
                            isMain ? "border-black" : "border-black/15",
                          )}
                        >
                          <Image
                            src={url}
                            alt="preview"
                            width={64}
                            height={64}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setProdForm((p) => ({ ...p, srcUrl: url }))
                            }
                            className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-[9px] text-center py-0.5"
                          >
                            {isMain ? "Ảnh chính" : "Đặt chính"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setProdForm((p) => {
                                const nextGallery = p.gallery.filter(
                                  (u) => u !== url,
                                );
                                return {
                                  ...p,
                                  gallery: nextGallery,
                                  srcUrl:
                                    p.srcUrl === url
                                      ? nextGallery[0] || ""
                                      : p.srcUrl,
                                };
                              })
                            }
                            className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full w-4 h-4 text-[10px] leading-none"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Mô tả</label>
                <textarea
                  rows={2}
                  value={prodForm.description}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
              </div>

              {/* Thông số sản phẩm động */}
              <div className="border-t border-black/10 pt-3 space-y-2">
                <span className="text-xs font-bold block">
                  Thông số sản phẩm (Hiển thị ở Chi tiết SP)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-black/60 mb-0.5">
                      Thành phần chất liệu
                    </label>
                    <input
                      type="text"
                      value={prodForm.material}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, material: e.target.value })
                      }
                      placeholder="100% Cotton"
                      className="w-full rounded-lg border border-black/15 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-black/60 mb-0.5">
                      Kiểu dáng
                    </label>
                    <input
                      type="text"
                      value={prodForm.fitType}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, fitType: e.target.value })
                      }
                      placeholder="Classic Fit"
                      className="w-full rounded-lg border border-black/15 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-black/60 mb-0.5">
                      Họa tiết
                    </label>
                    <input
                      type="text"
                      value={prodForm.pattern}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, pattern: e.target.value })
                      }
                      placeholder="Trơn / Kẻ sọc..."
                      className="w-full rounded-lg border border-black/15 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-black/60 mb-0.5">
                      Hướng dẫn bảo quản
                    </label>
                    <input
                      type="text"
                      value={prodForm.careInstructions}
                      onChange={(e) =>
                        setProdForm({
                          ...prodForm,
                          careInstructions: e.target.value,
                        })
                      }
                      placeholder="Giặt máy nước ấm..."
                      className="w-full rounded-lg border border-black/15 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Quản lý biến thể Màu + Size + Tồn kho */}
              <div className="border-t border-black/10 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">
                    Biến thể & Tồn kho ({variants.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => [
                        ...prev,
                        {
                          colorName: "Nâu",
                          colorCode: "bg-[#4F4631]",
                          size: "M",
                          stock: 10,
                        },
                      ])
                    }
                    className="text-xs underline font-medium"
                  >
                    + Thêm biến thể
                  </button>
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-1.5 items-center"
                    >
                      <select
                        value={v.colorName}
                        onChange={(e) => {
                          const preset = COLOR_PRESETS.find(
                            (c) => c.colorName === e.target.value,
                          );
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    colorName: e.target.value,
                                    colorCode:
                                      preset?.colorCode || row.colorCode,
                                  }
                                : row,
                            ),
                          );
                        }}
                        className="col-span-5 rounded-lg border border-black/15 px-2 py-1 text-xs bg-white"
                      >
                        {COLOR_PRESETS.map((c) => (
                          <option key={c.colorName} value={c.colorName}>
                            {c.colorName}
                          </option>
                        ))}
                      </select>
                      <select
                        value={v.size}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, size: e.target.value } : row,
                            ),
                          )
                        }
                        className="col-span-3 rounded-lg border border-black/15 px-2 py-1 text-xs bg-white"
                      >
                        {["XS", "S", "M", "L", "XL", "2XL"].map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, stock: Number(e.target.value) }
                                : row,
                            ),
                          )
                        }
                        className="col-span-3 rounded-lg border border-black/15 px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setVariants((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="col-span-1 text-xs text-red-600 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodForm.isActive}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, isActive: e.target.checked })
                    }
                  />
                  Đang bán
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodForm.isNewArrival}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        isNewArrival: e.target.checked,
                      })
                    }
                  />
                  Hàng mới về
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={prodForm.isBestSeller}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        isBestSeller: e.target.checked,
                      })
                    }
                  />
                  Bán chạy nhất
                </label>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit" className="rounded-full bg-black flex-1">
                  {editingId ? "Cập nhật" : "Thêm sản phẩm"}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetProductForm}
                    className="rounded-full"
                  >
                    Hủy
                  </Button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 border border-black/10 rounded-2xl p-5 overflow-x-auto">
              <h2 className="text-lg font-bold mb-3">
                Danh sách sản phẩm & Kho hàng
              </h2>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-black/10 text-black/60">
                    <th className="py-2 pr-3">Sản phẩm</th>
                    <th className="py-2 pr-3">Danh mục</th>
                    <th className="py-2 pr-3">Giá bán</th>
                    <th className="py-2 pr-3">Tồn kho</th>
                    <th className="py-2 pr-3">Trạng thái</th>
                    <th className="py-2">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const totalStock = (p.variants || []).reduce(
                      (sum, v) => sum + v.stock,
                      0,
                    );
                    return (
                      <tr key={p.id} className="border-b border-black/5">
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <Image
                              src={p.srcUrl}
                              alt={p.title}
                              width={40}
                              height={40}
                              className="w-10 h-10 rounded-lg object-cover bg-[#F0EEED]"
                            />
                            <span className="font-medium">{p.title}</span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">{p.category?.name}</td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          {formatVND(p.price)}
                          {p.discountPercentage > 0 && (
                            <span className="ml-1 text-xs text-red-600">
                              (-{p.discountPercentage}%)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={cn(
                              "font-semibold",
                              totalStock < 5 ? "text-red-600" : "text-black",
                            )}
                          >
                            {totalStock}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-xs font-medium",
                              p.isActive
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-gray-200 text-gray-700",
                            )}
                          >
                            {p.isActive ? "Đang bán" : "Ẩn"}
                          </span>
                        </td>
                        <td className="py-2.5 space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setProdForm({
                                title: p.title,
                                description: p.description || "",
                                price: p.price,
                                discountPercentage: p.discountPercentage,
                                dressStyle: p.dressStyle,
                                isNewArrival: p.isNewArrival,
                                isBestSeller: p.isBestSeller,
                                isActive: p.isActive,
                                srcUrl: p.srcUrl,
                                gallery:
                                  p.gallery && p.gallery.length > 0
                                    ? p.gallery
                                    : [p.srcUrl],
                                material: p.material || "100% Cotton",
                                careInstructions:
                                  p.careInstructions ||
                                  "Giặt máy nước lạnh/ấm nhẹ, sấy nhẹ",
                                fitType:
                                  p.fitType ||
                                  "Dáng suông cổ điển (Classic Fit)",
                                pattern: p.pattern || "Trơn",
                                categoryId: p.categoryId,
                              });
                              setVariants(
                                p.variants && p.variants.length > 0
                                  ? p.variants
                                  : DEFAULT_VARIANTS,
                              );
                            }}
                            className="text-xs underline font-medium"
                          >
                            Sửa
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              className="text-xs underline text-red-600 font-medium"
                            >
                              Xóa
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: QUẢN LÝ ĐƠN HÀNG */}
      {tab === "orders" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
            {(
              [
                ["ALL", "Tất cả"],
                ["PENDING", "Chờ xác nhận"],
                ["CONFIRMED", "Đang chuẩn bị hàng"],
                ["SHIPPING", "Đang giao"],
                ["DELIVERED", "Hoàn thành"],
                ["CANCELLED", "Đã hủy"],
              ] as Array<[string, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setOrderFilter(k)}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs font-medium",
                  orderFilter === k
                    ? "bg-black text-white"
                    : "bg-[#F0F0F0] text-black",
                )}
              >
                {label}
              </button>
            ))}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleExportOrdersCsv}
              className="rounded-full text-xs h-8 px-4"
            >
              Xuất CSV
            </Button>
          </div>

          <div className="space-y-4">
            {filteredOrders.map((o) => (
              <div
                key={o.id}
                className="border border-black/10 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3">
                  <div>
                    <p className="font-bold text-sm">
                      {o.orderCode}{" "}
                      {o.trackingCode && (
                        <span className="text-blue-700 font-medium">
                          • Vận đơn: {o.trackingCode}
                        </span>
                      )}{" "}
                      •{" "}
                      <span className="font-normal text-black/60">
                        {new Date(o.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </p>
                    <p className="text-xs text-black/70 mt-0.5">
                      Khách: <strong>{o.recipientName}</strong> (
                      {o.recipientPhone}) — {o.shippingAddress}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium",
                        o.paymentStatus === "PAID"
                          ? "bg-emerald-100 text-emerald-700"
                          : o.paymentStatus === "FAILED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800",
                      )}
                    >
                      {o.paymentMethod} •{" "}
                      {PAYMENT_STATUS_LABELS[o.paymentStatus]}
                    </span>
                    <select
                      value={o.status}
                      onChange={(e) =>
                        handleUpdateOrderStatus(
                          o.id,
                          e.target.value as OrderItem["status"],
                        )
                      }
                      className="rounded-full border border-black/20 px-3 py-1 text-xs font-medium bg-white"
                    >
                      {(
                        Object.keys(ORDER_STATUS_LABELS) as Array<
                          OrderItem["status"]
                        >
                      ).map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {o.items && o.items.length > 0 && (
                  <div className="space-y-1 text-xs sm:text-sm">
                    {o.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between"
                      >
                        <span>
                          {item.productTitle}{" "}
                          <span className="text-black/60">
                            (Size {item.size} • Màu {item.colorName}) ×{" "}
                            {item.quantity}
                          </span>
                        </span>
                        <span className="font-medium">
                          {formatVND(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between text-sm pt-1 border-t border-black/5">
                  <span className="text-xs text-emerald-700">
                    {o.voucherCode
                      ? `Voucher: ${o.voucherCode} (-${formatVND(o.voucherDiscount || 0)})`
                      : ""}
                  </span>
                  <span>
                    Tổng đơn:{" "}
                    <strong className="text-base">
                      {formatVND(o.totalAmount)}
                    </strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: QUẢN LÝ VOUCHER */}
      {tab === "vouchers" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {isAdmin && (
            <form
              onSubmit={handleCreateVoucher}
              className="lg:col-span-4 border border-black/10 rounded-2xl p-5 space-y-3"
            >
              <h2 className="text-lg font-bold">Tạo Voucher mới</h2>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Mã Voucher (viết hoa)
                </label>
                <input
                  type="text"
                  required
                  value={voucherForm.code}
                  onChange={(e) =>
                    setVoucherForm({
                      ...voucherForm,
                      code: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="VD: GIAM50K"
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mô tả</label>
                <input
                  type="text"
                  value={voucherForm.description}
                  onChange={(e) =>
                    setVoucherForm({
                      ...voucherForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Giảm trực tiếp 50.000 ₫..."
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Loại giảm giá
                  </label>
                  <select
                    value={voucherForm.discountType}
                    onChange={(e) =>
                      setVoucherForm({
                        ...voucherForm,
                        discountType: e.target.value as "PERCENTAGE" | "FIXED",
                      })
                    }
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm bg-white"
                  >
                    <option value="FIXED">Tiền mặt (VNĐ)</option>
                    <option value="PERCENTAGE">Phần trăm (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Giá trị giảm
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={voucherForm.discountValue}
                    onChange={(e) =>
                      setVoucherForm({
                        ...voucherForm,
                        discountValue: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Đơn tối thiểu (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={voucherForm.minOrderAmount}
                  onChange={(e) =>
                    setVoucherForm({
                      ...voucherForm,
                      minOrderAmount: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={voucherForm.isFirstOrderOnly}
                  onChange={(e) =>
                    setVoucherForm({
                      ...voucherForm,
                      isFirstOrderOnly: e.target.checked,
                    })
                  }
                />
                Chỉ áp dụng cho đơn hàng đầu tiên (0 đơn trước đó)
              </label>
              <Button type="submit" className="w-full rounded-full bg-black">
                Tạo Voucher
              </Button>
            </form>
          )}

          <div
            className={cn(
              "border border-black/10 rounded-2xl p-5 overflow-x-auto",
              isAdmin ? "lg:col-span-8" : "lg:col-span-12",
            )}
          >
            <h2 className="text-lg font-bold mb-3">Danh sách Voucher</h2>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-black/10 text-black/60">
                  <th className="py-2 pr-3">Mã</th>
                  <th className="py-2 pr-3">Mức giảm</th>
                  <th className="py-2 pr-3">Điều kiện</th>
                  <th className="py-2 pr-3">Đã dùng</th>
                  <th className="py-2">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {vouchers.map((v) => (
                  <tr key={v.id} className="border-b border-black/5">
                    <td className="py-2.5 pr-3">
                      <div className="font-bold">{v.code}</div>
                      <div className="text-xs text-black/60">
                        {v.description}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-700">
                      {v.discountType === "PERCENTAGE"
                        ? `${v.discountValue}%`
                        : formatVND(v.discountValue)}
                    </td>
                    <td className="py-2.5 pr-3 text-xs">
                      {v.isFirstOrderOnly && (
                        <span className="block text-blue-700 font-medium">
                          Đơn đầu tiên
                        </span>
                      )}
                      {v.minOrderAmount > 0
                        ? `Đơn từ ${formatVND(v.minOrderAmount)}`
                        : "Không giới hạn"}
                    </td>
                    <td className="py-2.5 pr-3">{v.usedCount}</td>
                    <td className="py-2.5 space-x-2">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => handleToggleVoucher(v)}
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-xs font-medium",
                          v.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-200 text-gray-700",
                        )}
                      >
                        {v.isActive ? "Đang bật" : "Đã tắt"}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeleteVoucher(v.id)}
                          className="text-xs underline text-red-600"
                        >
                          Xóa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: QUẢN LÝ HOÀN / ĐỔI HÀNG */}
      {tab === "returns" && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold">
            Danh sách Yêu cầu Hoàn / Đổi hàng ({returns.length})
          </h2>
          {returns.length === 0 ? (
            <div className="border border-black/10 rounded-2xl p-8 text-center text-sm text-black/60">
              Chưa có yêu cầu hoàn/đổi hàng nào từ khách hàng.
            </div>
          ) : (
            <div className="space-y-4">
              {returns.map((r) => (
                <div
                  key={r.id}
                  className="border border-black/10 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
                    <div>
                      <p className="font-bold text-sm">
                        {r.type === "EXCHANGE" ? "Đổi hàng" : "Hoàn hàng"} • Đơn{" "}
                        {r.order?.orderCode}{" "}
                        {r.order?.trackingCode && `(${r.order.trackingCode})`}
                      </p>
                      <p className="text-xs text-black/60">
                        Khách: {r.user?.name} ({r.user?.email} •{" "}
                        {r.user?.phone || "N/A"}) —{" "}
                        {new Date(r.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#F0F0F0] text-xs font-semibold">
                      {RETURN_STATUS_LABELS[r.status]}
                    </span>
                  </div>

                  <div className="text-sm space-y-1">
                    <p>
                      Sản phẩm xác thực: <strong>{r.productTitle}</strong>{" "}
                      (Size {r.size} • Màu {r.colorName})
                    </p>
                    <p className="text-xs text-black/75">
                      <strong>Lý do:</strong> {r.reason}
                    </p>
                    <p className="text-xs text-black/75">
                      <strong>Mô tả:</strong> {r.description}
                    </p>
                    {r.imageUrl && (
                      <a
                        href={r.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-600 underline inline-block"
                      >
                        Xem ảnh minh họa khách gửi
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-black/5">
                    <input
                      type="text"
                      value={returnNotes[r.id] ?? r.adminNote ?? ""}
                      onChange={(e) =>
                        setReturnNotes((prev) => ({
                          ...prev,
                          [r.id]: e.target.value,
                        }))
                      }
                      placeholder="Nhập ghi chú phản hồi cho khách..."
                      className="flex-1 rounded-xl border border-black/15 px-3 py-1.5 text-xs"
                    />
                    <select
                      value={r.status}
                      onChange={(e) =>
                        handleUpdateReturnStatus(
                          r.id,
                          e.target.value as ReturnRequestItem["status"],
                        )
                      }
                      className="rounded-xl border border-black/20 px-3 py-1.5 text-xs font-medium bg-white"
                    >
                      {(
                        Object.keys(RETURN_STATUS_LABELS) as Array<
                          ReturnRequestItem["status"]
                        >
                      ).map((st) => (
                        <option key={st} value={st}>
                          {RETURN_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 6: QUẢN LÝ KHÁCH HÀNG & PHÂN QUYỀN (CHỈ ADMIN) */}
      {tab === "users" && isAdmin && (
        <section className="border border-black/10 rounded-2xl p-5 overflow-x-auto">
          <h2 className="text-lg font-bold mb-3">
            Quản lý Khách hàng & Phân quyền
          </h2>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-black/10 text-black/60">
                <th className="py-2 pr-4">Họ tên / Email</th>
                <th className="py-2 pr-4">Xác minh Email</th>
                <th className="py-2 pr-4">Đơn hàng / Chi tiêu</th>
                <th className="py-2 pr-4">Vai trò</th>
                <th className="py-2">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-black/5">
                  <td className="py-3 pr-4">
                    <div className="font-medium">{u.name}</div>
                    <div className="text-xs text-black/60">{u.email}</div>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-xs font-medium",
                        u.isVerified
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-800",
                      )}
                    >
                      {u.isVerified ? "Đã xác minh" : "Chưa xác minh"}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <div>{u.totalOrders} đơn</div>
                    <div className="text-xs text-black/60">
                      {formatVND(u.totalSpent)}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <select
                      disabled={u.id === user.id}
                      value={u.role}
                      onChange={(e) =>
                        handleChangeRole(u, e.target.value as UserItem["role"])
                      }
                      className="rounded-lg border border-black/15 px-2.5 py-1 text-xs bg-white disabled:opacity-50"
                    >
                      <option value="USER">USER</option>
                      <option value="STAFF">STAFF</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      disabled={u.id === user.id}
                      onClick={() => handleToggleLock(u)}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium disabled:opacity-40",
                        u.isActive
                          ? "bg-red-50 text-red-700 hover:bg-red-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
                      )}
                    >
                      {u.isActive ? "Khóa tài khoản" : "Mở khóa"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* TAB 7: GIÁM SÁT AI CHATBOT */}
      {tab === "chatbot" && chatStats && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="border border-black/10 rounded-2xl p-5">
              <p className="text-xs text-black/60 uppercase">
                Lượt gọi hôm nay / tháng này
              </p>
              <p className="text-2xl font-bold mt-1">
                {chatStats.todayCalls}{" "}
                <span className="text-sm font-normal text-black/60">
                  / {chatStats.monthCalls} tháng này
                </span>
              </p>
            </div>
            <div className="border border-black/10 rounded-2xl p-5">
              <p className="text-xs text-black/60 uppercase">
                Tổng lượt hội thoại
              </p>
              <p className="text-2xl font-bold mt-1">{chatStats.totalCalls}</p>
            </div>
            <div className="border border-black/10 rounded-2xl p-5">
              <p className="text-xs text-black/60 uppercase">
                Tổng Token tiêu thụ
              </p>
              <p className="text-2xl font-bold mt-1">
                {chatStats.totalTokens.toLocaleString("vi-VN")}
              </p>
              <p className="text-xs text-black/60 mt-1">
                Input: {chatStats.promptTokens.toLocaleString("vi-VN")} •
                Output: {chatStats.completionTokens.toLocaleString("vi-VN")}
              </p>
            </div>
          </div>

          <div className="border border-black/10 rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold">
              Nhật ký hội thoại gần đây (Chat Logs)
            </h2>
            {chatStats.logs.length === 0 ? (
              <p className="text-sm text-black/60">
                Chưa có lịch sử hội thoại nào được ghi nhận.
              </p>
            ) : (
              <div className="space-y-3">
                {chatStats.logs.map((log) => (
                  <div
                    key={log.id}
                    className="border border-black/10 rounded-xl p-4 space-y-2 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-black/60">
                      <span>
                        {new Date(log.createdAt).toLocaleString("vi-VN")} •{" "}
                        <strong>{log.modelUsed}</strong>
                      </span>
                      <span>
                        Tools:{" "}
                        <strong>
                          {log.toolsCalled.length > 0
                            ? log.toolsCalled.join(", ")
                            : "Không gọi"}
                        </strong>{" "}
                        • {log.totalTokens} tokens
                      </span>
                    </div>
                    <p>
                      <strong className="text-black">Khách hỏi:</strong>{" "}
                      {log.userMessage}
                    </p>
                    <p className="text-black/75 bg-[#F7F7F7] rounded-lg p-2.5 whitespace-pre-line">
                      <strong>AI trả lời:</strong> {log.botReply}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 8: NHẬT KÝ QUẢN TRỊ (AUDIT LOG) */}
      {tab === "audit" && isAdmin && (
        <section className="border border-black/10 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">
              Nhật ký thao tác quản trị (Audit Log)
            </h2>
            <Button
              type="button"
              variant="outline"
              onClick={loadAll}
              className="rounded-full text-xs h-8 px-4"
            >
              Làm mới
            </Button>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-black/60">
              Chưa có thao tác quản trị nào được ghi nhận.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-black/10 text-black/60">
                    <th className="py-2 pr-3">Thời gian</th>
                    <th className="py-2 pr-3">Người thực hiện</th>
                    <th className="py-2 pr-3">Hành động</th>
                    <th className="py-2 pr-3">Đối tượng</th>
                    <th className="py-2">Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr
                      key={log.id}
                      className="border-b border-black/5 align-top"
                    >
                      <td className="py-2.5 pr-3 whitespace-nowrap text-black/70">
                        {new Date(log.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium">
                          {log.actor?.email || log.actorEmail || "Hệ thống"}
                        </div>
                        <div className="text-[11px] text-black/50">
                          {log.actorRole || log.actor?.role || "-"}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="px-2 py-0.5 rounded-full bg-[#F0F0F0] font-mono text-[11px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {log.entityType}
                        {log.entityId ? ` #${log.entityId}` : ""}
                      </td>
                      <td className="py-2.5 font-mono text-[11px] text-black/70 break-all max-w-xs">
                        {log.details ? JSON.stringify(log.details) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
