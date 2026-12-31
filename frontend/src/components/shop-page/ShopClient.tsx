"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BreadcrumbShop from "@/components/shop-page/BreadcrumbShop";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MobileFilters from "@/components/shop-page/filters/MobileFilters";
import Filters, { ShopFilterState } from "@/components/shop-page/filters";
import { FiSliders } from "react-icons/fi";
import ProductCard from "@/components/common/ProductCard";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { apiFetch } from "@/lib/api";
import { mapApiProduct, Product } from "@/types/product.types";
import {
  newArrivalsData,
  relatedProductData,
  topSellingData,
} from "@/data/mockProducts";

const STYLE_LABELS: Record<string, string> = {
  CASUAL: "Thường ngày",
  FORMAL: "Trang trọng",
  PARTY: "Dự tiệc",
  GYM: "Thể thao",
};

const CATEGORY_LABELS: Record<string, string> = {
  "ao-thun": "Áo thun",
  "quan-short": "Quần short",
  "ao-so-mi": "Áo sơ mi",
  "ao-hoodie": "Áo hoodie",
  "quan-jeans": "Quần jeans",
};

const fallbackCatalog: Product[] = [
  ...newArrivalsData,
  ...topSellingData,
  ...relatedProductData,
];

export default function ShopClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const categoryParam = searchParams.get("category") || "";
  const styleParam = (searchParams.get("style") || "").toUpperCase();
  const minPriceParam = Number(searchParams.get("minPrice") || 0);
  const maxPriceParam = Number(searchParams.get("maxPrice") || 1000000);
  const colorParam = searchParams.get("color") || "";
  const sizeParam = searchParams.get("size") || "";
  const searchParam = searchParams.get("search") || "";
  const onSaleParam = searchParams.get("onSale") === "true";
  const isNewArrivalParam = searchParams.get("isNewArrival") === "true";
  const sortParam = searchParams.get("sort") || "popular";
  const pageParam = Math.max(1, Number(searchParams.get("page") || 1));

  const [draftFilters, setDraftFilters] = useState<ShopFilterState>({
    category: categoryParam,
    style: styleParam,
    priceRange: [minPriceParam, maxPriceParam],
    color: colorParam,
    size: sizeParam,
  });

  useEffect(() => {
    setDraftFilters({
      category: categoryParam,
      style: styleParam,
      priceRange: [minPriceParam, maxPriceParam],
      color: colorParam,
      size: sizeParam,
    });
  }, [
    categoryParam,
    styleParam,
    minPriceParam,
    maxPriceParam,
    colorParam,
    sizeParam,
  ]);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const pushQuery = useCallback(
    (overrides: Record<string, string | number | boolean | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(overrides)) {
        if (v === undefined || v === "" || v === false) {
          next.delete(k);
        } else {
          next.set(k, String(v));
        }
      }
      const qs = next.toString();
      router.push(qs ? `/shop?${qs}` : "/shop");
    },
    [router, searchParams],
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (categoryParam) params.set("category", categoryParam);
        if (styleParam) params.set("style", styleParam);
        if (minPriceParam > 0) params.set("minPrice", String(minPriceParam));
        if (maxPriceParam < 1000000) params.set("maxPrice", String(maxPriceParam));
        if (colorParam) params.set("color", colorParam);
        if (sizeParam) params.set("size", sizeParam);
        if (searchParam) params.set("search", searchParam);
        if (onSaleParam) params.set("onSale", "true");
        if (isNewArrivalParam) params.set("isNewArrival", "true");
        params.set("sort", sortParam);
        params.set("page", String(pageParam));
        params.set("limit", "9");

        const res = await apiFetch<{
          items: any[];
          pagination: { total: number; totalPages: number };
        }>(`/products?${params.toString()}`);

        if (!active) return;
        setProducts(res.items.map(mapApiProduct));
        setTotal(res.pagination.total);
        setTotalPages(Math.max(1, res.pagination.totalPages));
      } catch {
        if (!active) return;
        let filtered = [...fallbackCatalog];
        if (searchParam) {
          filtered = filtered.filter((p) =>
            p.title.toLowerCase().includes(searchParam.toLowerCase()),
          );
        }
        if (onSaleParam) {
          filtered = filtered.filter(
            (p) => p.discount.percentage > 0 || p.discount.amount > 0,
          );
        }
        if (minPriceParam > 0 || maxPriceParam < 1000000) {
          filtered = filtered.filter(
            (p) => p.price >= minPriceParam && p.price <= maxPriceParam,
          );
        }
        if (sortParam === "price_asc") {
          filtered.sort((a, b) => a.price - b.price);
        } else if (sortParam === "price_desc") {
          filtered.sort((a, b) => b.price - a.price);
        } else {
          filtered.sort((a, b) => b.rating - a.rating);
        }
        setProducts(filtered);
        setTotal(filtered.length);
        setTotalPages(1);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [
    categoryParam,
    styleParam,
    minPriceParam,
    maxPriceParam,
    colorParam,
    sizeParam,
    searchParam,
    onSaleParam,
    isNewArrivalParam,
    sortParam,
    pageParam,
  ]);

  const headingTitle = useMemo(() => {
    if (searchParam) return `Kết quả: "${searchParam}"`;
    if (categoryParam && CATEGORY_LABELS[categoryParam]) {
      return CATEGORY_LABELS[categoryParam];
    }
    if (styleParam && STYLE_LABELS[styleParam]) {
      return STYLE_LABELS[styleParam];
    }
    if (onSaleParam) return "Sản phẩm đang giảm giá";
    if (isNewArrivalParam) return "Hàng mới về";
    return "Tất cả sản phẩm";
  }, [searchParam, categoryParam, styleParam, onSaleParam, isNewArrivalParam]);

  const handleApplyFilters = () => {
    pushQuery({
      category: draftFilters.category,
      style: draftFilters.style,
      minPrice: draftFilters.priceRange[0] > 0 ? draftFilters.priceRange[0] : "",
      maxPrice:
        draftFilters.priceRange[1] < 1000000 ? draftFilters.priceRange[1] : "",
      color: draftFilters.color,
      size: draftFilters.size,
      page: 1,
    });
  };

  const handleResetFilters = () => {
    setDraftFilters({
      category: "",
      style: "",
      priceRange: [0, 1000000],
      color: "",
      size: "",
    });
    router.push("/shop");
  };

  const startIdx = total === 0 ? 0 : (pageParam - 1) * 9 + 1;
  const endIdx = Math.min(pageParam * 9, total);

  return (
    <main className="pb-20">
      <div className="max-w-frame mx-auto px-4 xl:px-0">
        <hr className="h-[1px] border-t-black/10 mb-5 sm:mb-6" />
        <BreadcrumbShop />
        <div className="flex md:space-x-5 items-start">
          <div className="hidden md:block min-w-[295px] max-w-[295px] border border-black/10 rounded-[20px] px-5 md:px-6 py-5 space-y-5 md:space-y-6">
            <div className="flex items-center justify-between">
              <span className="font-bold text-black text-xl">Bộ lọc</span>
              <FiSliders className="text-2xl text-black/40" />
            </div>
            <Filters
              filters={draftFilters}
              onChange={setDraftFilters}
              onApply={handleApplyFilters}
              onReset={handleResetFilters}
            />
          </div>
          <div className="flex flex-col w-full space-y-5">
            <div className="flex flex-col lg:flex-row lg:justify-between gap-3">
              <div className="flex items-center justify-between">
                <h1 className="font-bold text-2xl md:text-[32px]">
                  {headingTitle}
                </h1>
                <MobileFilters
                  filters={draftFilters}
                  onChange={setDraftFilters}
                  onApply={handleApplyFilters}
                  onReset={handleResetFilters}
                />
              </div>
              <div className="flex flex-col sm:items-center sm:flex-row">
                <span className="text-sm md:text-base text-black/60 mr-3">
                  Hiển thị {startIdx}-{endIdx} trên {total} sản phẩm
                </span>
                <div className="flex items-center">
                  Sắp xếp theo:{" "}
                  <Select
                    value={sortParam}
                    onValueChange={(val) => pushQuery({ sort: val, page: 1 })}
                  >
                    <SelectTrigger className="font-medium text-sm px-1.5 sm:text-base w-fit text-black bg-transparent shadow-none border-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="popular">Phổ biến nhất</SelectItem>
                      <SelectItem value="newest">Mới nhất</SelectItem>
                      <SelectItem value="price_asc">Giá thấp đến cao</SelectItem>
                      <SelectItem value="price_desc">Giá cao đến thấp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="py-16 text-center text-black/60">
                Đang tải danh sách sản phẩm...
              </div>
            ) : products.length === 0 ? (
              <div className="py-16 text-center border border-black/10 rounded-[20px]">
                <p className="text-black/70 mb-4">
                  Không tìm thấy sản phẩm nào khớp với bộ lọc hiện tại.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 rounded-full bg-black text-white text-sm font-medium"
                >
                  Xem tất cả sản phẩm
                </button>
              </div>
            ) : (
              <div className="w-full grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} data={product} />
                ))}
              </div>
            )}

            <hr className="border-t-black/10" />
            {totalPages > 1 && (
              <Pagination className="justify-between">
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pageParam > 1) pushQuery({ page: pageParam - 1 });
                  }}
                  className="border border-black/10"
                />
                <PaginationContent>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (p) => (
                      <PaginationItem key={p}>
                        <PaginationLink
                          href="#"
                          isActive={p === pageParam}
                          onClick={(e) => {
                            e.preventDefault();
                            pushQuery({ page: p });
                          }}
                          className="text-black/50 font-medium text-sm"
                        >
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    ),
                  )}
                </PaginationContent>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pageParam < totalPages)
                      pushQuery({ page: pageParam + 1 });
                  }}
                  className="border border-black/10"
                />
              </Pagination>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
