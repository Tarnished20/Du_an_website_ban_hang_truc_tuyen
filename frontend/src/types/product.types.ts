export type Discount = {
  amount: number;
  percentage: number;
};

export type ProductVariant = {
  id?: number;
  colorName: string;
  colorCode: string;
  size: string;
  stock: number;
};

export type ProductReviewReply = {
  id: number;
  reviewId: number;
  userId: number;
  content: string;
  createdAt: string;
  user?: {
    id: number;
    name: string;
    role?: "USER" | "STAFF" | "ADMIN";
  };
};

export type ProductReviewItem = {
  id: number;
  rating: number;
  content: string;
  userId?: number;
  createdAt: string;
  user?: {
    id: number;
    name: string;
    role?: "USER" | "STAFF" | "ADMIN";
  };
  replies?: ProductReviewReply[];
};

export type Product = {
  id: number;
  title: string;
  slug?: string;
  description?: string | null;
  srcUrl: string;
  gallery?: string[];
  price: number;
  discount: Discount;
  rating: number;
  reviewCount?: number;
  dressStyle?: string;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  isActive?: boolean;
  material?: string | null;
  careInstructions?: string | null;
  fitType?: string | null;
  pattern?: string | null;
  categoryId?: number;
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  variants?: ProductVariant[];
  reviews?: ProductReviewItem[];
  _count?: {
    reviews: number;
  };
};

export function mapApiProduct(raw: any): Product {
  const reviewsList: ProductReviewItem[] | undefined = raw.reviews;
  const reviewCount =
    raw._count?.reviews ??
    (Array.isArray(reviewsList) ? reviewsList.length : undefined);

  const computedRating =
    Array.isArray(reviewsList) && reviewsList.length > 0
      ? Number(
          (
            reviewsList.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
            reviewsList.length
          ).toFixed(1),
        )
      : (raw.rating ?? 0);

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    description: raw.description,
    srcUrl: raw.srcUrl,
    gallery: raw.gallery ?? [raw.srcUrl],
    price: raw.price,
    discount: raw.discount ?? {
      amount: raw.discountAmount ?? 0,
      percentage: raw.discountPercentage ?? 0,
    },
    rating: computedRating,
    reviewCount,
    dressStyle: raw.dressStyle,
    isNewArrival: raw.isNewArrival,
    isBestSeller: raw.isBestSeller,
    isActive: raw.isActive,
    material: raw.material,
    careInstructions: raw.careInstructions,
    fitType: raw.fitType,
    pattern: raw.pattern,
    categoryId: raw.categoryId,
    category: raw.category,
    variants: raw.variants,
    reviews: reviewsList,
    _count: raw._count,
  };
}
