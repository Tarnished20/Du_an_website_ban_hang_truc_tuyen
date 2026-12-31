import React, { Suspense } from "react";
import ShopClient from "@/components/shop-page/ShopClient";

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-frame mx-auto px-4 py-16 text-center text-black/60">
          Đang tải cửa hàng...
        </div>
      }
    >
      <ShopClient />
    </Suspense>
  );
}
