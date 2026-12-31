import ProductListSec from "@/components/common/ProductListSec";
import BreadcrumbProduct from "@/components/product-page/BreadcrumbProduct";
import Header from "@/components/product-page/Header";
import Tabs from "@/components/product-page/Tabs";
import {
  newArrivalsData,
  relatedProductData,
  topSellingData,
} from "@/data/mockProducts";
import { apiFetch } from "@/lib/api";
import { mapApiProduct, Product } from "@/types/product.types";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const fallbackAll: Product[] = [
  ...newArrivalsData,
  ...topSellingData,
  ...relatedProductData,
];

async function loadProduct(idOrSlug: string): Promise<{
  product: Product | null;
  related: Product[];
}> {
  try {
    const raw = await apiFetch<any>(`/products/${idOrSlug}`);
    const relatedRes = await apiFetch<{ items: any[] }>("/products?limit=4");
    return {
      product: mapApiProduct(raw),
      related:
        relatedRes.items?.length > 0
          ? relatedRes.items.map(mapApiProduct)
          : relatedProductData,
    };
  } catch {
    const found =
      fallbackAll.find((p) => p.id === Number(idOrSlug)) || null;
    return {
      product: found,
      related: relatedProductData,
    };
  }
}

export default async function ProductPage({
  params,
}: {
  params: { slug: string[] };
}) {
  const { product: productData, related } = await loadProduct(params.slug[0]);

  if (!productData?.title) {
    notFound();
  }

  return (
    <main>
      <div className="max-w-frame mx-auto px-4 xl:px-0">
        <hr className="h-[1px] border-t-black/10 mb-5 sm:mb-6" />
        <BreadcrumbProduct title={productData?.title ?? "sản phẩm"} />
        <section className="mb-11">
          <Header data={productData} />
        </section>
        <Tabs
          product={productData}
          productId={productData.id}
          initialReviews={productData.reviews}
        />
      </div>
      <div className="mb-[50px] sm:mb-20">
        <ProductListSec title="CÓ THỂ BẠN CŨNG THÍCH" data={related} />
      </div>
    </main>
  );
}
