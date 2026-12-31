"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn, formatVND } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";

function VnpayReturnInner() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<{
    loading: boolean;
    success: boolean;
    message: string;
    orderCode?: string;
    totalAmount?: number;
  }>({
    loading: true,
    success: false,
    message: "Đang xác thực kết quả giao dịch VNPay...",
  });

  useEffect(() => {
    const queryString = searchParams.toString();
    if (!queryString) {
      setStatus({
        loading: false,
        success: false,
        message: "Không có dữ liệu giao dịch trả về từ VNPay.",
      });
      return;
    }

    apiFetch<{
      success: boolean;
      message: string;
      order?: { orderCode: string; totalAmount: number };
    }>(`/orders/vnpay-return?${queryString}`)
      .then((res) => {
        setStatus({
          loading: false,
          success: res.success,
          message: res.message,
          orderCode: res.order?.orderCode,
          totalAmount: res.order?.totalAmount,
        });
      })
      .catch((err: any) => {
        setStatus({
          loading: false,
          success: false,
          message: err?.message || "Lỗi xác thực thanh toán VNPay.",
        });
      });
  }, [searchParams]);

  return (
    <main className="max-w-frame mx-auto px-4 py-16 flex justify-center">
      <div className="w-full max-w-lg border border-black/10 rounded-[20px] p-8 text-center space-y-4">
        <h1
          className={cn([
            integralCF.className,
            "text-2xl sm:text-3xl uppercase",
          ])}
        >
          {status.loading
            ? "Đang xử lý..."
            : status.success
              ? "Thanh toán thành công"
              : "Thanh toán chưa hoàn tất"}
        </h1>
        <p className="text-sm text-black/70">{status.message}</p>
        {status.orderCode && (
          <div className="bg-[#F5F5F5] rounded-xl p-4 text-sm space-y-1">
            <p>
              Mã đơn: <strong>{status.orderCode}</strong>
            </p>
            {status.totalAmount !== undefined && (
              <p>
                Số tiền: <strong>{formatVND(status.totalAmount)}</strong>
              </p>
            )}
          </div>
        )}
        <div className="flex justify-center gap-3 pt-2">
          <Button asChild className="rounded-full bg-black px-6">
            <Link href="/profile">Xem đơn hàng</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full px-6">
            <Link href="/shop">Về cửa hàng</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

export default function VnpayReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-frame mx-auto px-4 py-16 text-center text-black/60">
          Đang xử lý kết quả VNPay...
        </div>
      }
    >
      <VnpayReturnInner />
    </Suspense>
  );
}
