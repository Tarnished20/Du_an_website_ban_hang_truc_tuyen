"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";

const BANNER_CLOSED_KEY = "shopco_top_banner_closed";

const TopBanner = () => {
  const { user, loading } = useAuth();
  const [closed, setClosed] = useState(true);

  useEffect(() => {
    const isClosed =
      typeof window !== "undefined" &&
      localStorage.getItem(BANNER_CLOSED_KEY) === "1";
    setClosed(isClosed);
  }, []);

  if (loading || user || closed) {
    return null;
  }

  const handleClose = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(BANNER_CLOSED_KEY, "1");
    }
    setClosed(true);
  };

  return (
    <div className="bg-black text-white text-center py-2 px-8 sm:px-4 xl:px-0">
      <div className="relative max-w-frame mx-auto">
        <p className="text-xs sm:text-sm">
          Đăng ký ngay để nhận ưu đãi 20% cho đơn hàng đầu tiên.{" "}
          <Link href="/register" className="underline font-medium">
            Đăng ký ngay
          </Link>
        </p>
        <Button
          variant="ghost"
          onClick={handleClose}
          className="hover:bg-transparent absolute right-0 top-1/2 -translate-y-1/2 w-fit h-fit p-1 flex"
          size="icon"
          type="button"
          aria-label="đóng biểu ngữ"
        >
          <Image
            priority
            src="/icons/times.svg"
            height={13}
            width={13}
            alt="đóng biểu ngữ"
          />
        </Button>
      </div>
    </div>
  );
};

export default TopBanner;
