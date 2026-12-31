"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useWishlist } from "@/lib/wishlist-context";
import { cn } from "@/lib/utils";

export default function WishlistButton({
  productId,
  className,
}: {
  productId: number;
  className?: string;
}) {
  const { user } = useAuth();
  const { ids, toggle } = useWishlist();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const isLiked = ids.has(productId);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      router.push("/login");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await toggle(productId);
    } catch {
      // Ignore toggle error silently in card corner button
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-label={isLiked ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"}
      title={isLiked ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"}
      className={cn(
        "w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center transition-transform active:scale-95",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className={cn(
          "w-4 h-4 transition-colors",
          isLiked ? "fill-red-500 stroke-red-500" : "fill-none stroke-black/70",
        )}
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
        />
      </svg>
    </button>
  );
}
