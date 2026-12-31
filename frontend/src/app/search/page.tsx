"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { integralCF } from "@/styles/fonts";
import { cn } from "@/lib/utils";
import Image from "next/image";

export default function SearchPage() {
  const [keyword, setKeyword] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = keyword.trim();
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <main className="max-w-frame mx-auto px-4 py-10 min-h-[55vh]">
      <h1
        className={cn([
          integralCF.className,
          "text-2xl md:text-4xl uppercase mb-6",
        ])}
      >
        Tìm kiếm sản phẩm
      </h1>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-3 max-w-2xl"
      >
        <div className="flex items-center bg-[#F0F0F0] rounded-full px-4 py-3 flex-1">
          <Image
            src="/icons/search.svg"
            height={20}
            width={20}
            alt="tìm kiếm"
            className="mr-3"
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập tên áo thun, quần jeans, sơ mi..."
            className="bg-transparent w-full outline-none text-sm sm:text-base"
            autoFocus
          />
        </div>
        <Button type="submit" className="rounded-full bg-black px-8 h-12">
          Tìm kiếm
        </Button>
      </form>
    </main>
  );
}
