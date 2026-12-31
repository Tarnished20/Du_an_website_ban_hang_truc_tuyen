"use client";

import { Button } from "@/components/ui/button";
import React, { useEffect, useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Rating from "@/components/ui/Rating";
import { IoIosCheckmarkCircle } from "react-icons/io";
import { ProductReviewItem, ProductReviewReply } from "@/types/product.types";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import Link from "next/link";

const ROLE_BADGE: Record<string, string> = {
  ADMIN: "Quản trị viên",
  STAFF: "Nhân viên",
};

const ReviewsContent = ({
  productId,
  initialReviews,
}: {
  productId?: number;
  initialReviews?: ProductReviewItem[];
}) => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ProductReviewItem[]>(
    () => initialReviews || [],
  );
  const [sortBy, setSortBy] = useState<string>("latest");
  const [showForm, setShowForm] = useState(false);
  const [canReview, setCanReview] = useState<boolean>(false);
  const [checkingPurchase, setCheckingPurchase] = useState<boolean>(false);
  const [rating, setRating] = useState<number>(5);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [replyOpenId, setReplyOpenId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);

  useEffect(() => {
    if (!user || !productId || user.role !== "USER") {
      setCanReview(false);
      return;
    }
    setCheckingPurchase(true);
    apiFetch<{ canReview: boolean }>(
      `/reviews/can-review?productId=${productId}`,
    )
      .then((res) => setCanReview(res.canReview))
      .catch(() => setCanReview(false))
      .finally(() => setCheckingPurchase(false));
  }, [user, productId]);

  const sortedReviews = useMemo(() => {
    const list = [...reviews];
    if (sortBy === "oldest") {
      return list.reverse();
    }
    if (sortBy === "most-relevant") {
      return list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [reviews, sortBy]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const created = await apiFetch<ProductReviewItem>("/reviews", {
        method: "POST",
        body: JSON.stringify({ productId, rating, content }),
      });
      setReviews((prev) => [created, ...prev]);
      setContent("");
      setShowForm(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể gửi đánh giá");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm("Bạn có chắc muốn xóa đánh giá này?")) return;
    try {
      await apiFetch(`/reviews/${reviewId}`, { method: "DELETE" });
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (err: any) {
      alert(err?.message || "Không thể xóa đánh giá");
    }
  };

  const handleSendReply = async (reviewId: number) => {
    if (!replyText.trim()) return;
    setReplyLoading(true);
    try {
      const created = await apiFetch<ProductReviewReply>(
        `/reviews/${reviewId}/replies`,
        {
          method: "POST",
          body: JSON.stringify({ content: replyText }),
        },
      );
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, replies: [...(r.replies || []), created] }
            : r,
        ),
      );
      setReplyText("");
      setReplyOpenId(null);
    } catch (err: any) {
      alert(err?.message || "Không thể gửi phản hồi");
    } finally {
      setReplyLoading(false);
    }
  };

  const handleDeleteReply = async (reviewId: number, replyId: number) => {
    if (!confirm("Xóa phản hồi này?")) return;
    try {
      await apiFetch(`/reviews/replies/${replyId}`, { method: "DELETE" });
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                replies: (r.replies || []).filter((rp) => rp.id !== replyId),
              }
            : r,
        ),
      );
    } catch (err: any) {
      alert(err?.message || "Không thể xóa phản hồi");
    }
  };

  const isStaffOrAdmin = user?.role === "ADMIN" || user?.role === "STAFF";

  return (
    <section>
      <div className="flex items-center justify-between flex-col sm:flex-row mb-5 sm:mb-6">
        <div className="flex items-center mb-4 sm:mb-0">
          <h3 className="text-xl sm:text-2xl font-bold text-black mr-2">
            Tất cả đánh giá
          </h3>
          <span className="text-sm sm:text-base text-black/60">
            ({reviews.length})
          </span>
        </div>
        <div className="flex items-center space-x-2.5">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="min-w-[140px] font-medium text-xs sm:text-base px-4 py-3 sm:px-5 sm:py-4 text-black bg-[#F0F0F0] border-none rounded-full h-12">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="latest">Mới nhất</SelectItem>
              <SelectItem value="most-relevant">Đánh giá cao</SelectItem>
              <SelectItem value="oldest">Cũ nhất</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="sm:min-w-[166px] px-4 py-3 sm:px-5 sm:py-4 rounded-full bg-black font-medium text-xs sm:text-base h-12"
          >
            {showForm ? "Đóng biểu mẫu" : "Viết đánh giá"}
          </Button>
        </div>
      </div>

      {showForm && (
        <div className="border border-black/10 rounded-[20px] p-5 mb-6 bg-[#F9F9F9]">
          {!user ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-sm text-black/70">
                Vui lòng đăng nhập và mua sản phẩm để viết đánh giá.
              </p>
              <Button asChild className="rounded-full bg-black">
                <Link href="/login">Đăng nhập ngay</Link>
              </Button>
            </div>
          ) : checkingPurchase ? (
            <p className="text-sm text-black/60">
              Đang kiểm tra lịch sử mua hàng...
            </p>
          ) : !canReview ? (
            <p className="text-sm text-amber-800 bg-amber-50 px-4 py-3 rounded-xl">
              Bạn chưa mua hoặc chưa nhận sản phẩm này thành công (trạng thái
              Đã giao) nên chưa thể viết đánh giá.
            </p>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div className="flex items-center space-x-3">
                <label className="text-sm font-medium">Số sao:</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="border border-black/15 rounded-lg px-3 py-1.5 text-sm bg-white"
                >
                  {[5, 4, 3, 2, 1].map((star) => (
                    <option key={star} value={star}>
                      {star} sao
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                required
                minLength={5}
                placeholder="Chia sẻ cảm nhận của bạn về chất liệu, kích cỡ và kiểu dáng..."
                className="w-full rounded-xl border border-black/15 p-3 text-sm bg-white"
              />
              {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}
              <Button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-black px-6"
              >
                {submitting ? "Đang gửi..." : "Gửi đánh giá"}
              </Button>
            </form>
          )}
        </div>
      )}

      {sortedReviews.length === 0 ? (
        <div className="text-center py-10 border border-black/10 rounded-[20px] text-sm text-black/60">
          Chưa có đánh giá nào cho sản phẩm này.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5 sm:mb-9">
          {sortedReviews.map((review) => {
            const ownerId = review.userId ?? review.user?.id;
            const canDeleteReview =
              isStaffOrAdmin || (user && ownerId === user.id);
            const canReplyReview =
              isStaffOrAdmin || (user && ownerId === user.id);

            return (
              <div
                key={review.id}
                className="bg-white border border-black/10 rounded-[20px] p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Rating
                      initialValue={review.rating}
                      allowFraction
                      SVGclassName="inline-block"
                      size={21}
                      readonly
                    />
                    <div className="flex items-center gap-3 text-xs">
                      {canReplyReview && (
                        <button
                          type="button"
                          onClick={() =>
                            setReplyOpenId(
                              replyOpenId === review.id ? null : review.id,
                            )
                          }
                          className="underline font-medium text-black"
                        >
                          Trả lời
                        </button>
                      )}
                      {canDeleteReview && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(review.id)}
                          className="underline text-red-600 font-medium"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <strong className="text-black sm:text-lg">
                      {review.user?.name || "Khách hàng"}
                    </strong>
                    <IoIosCheckmarkCircle className="text-[#01AB31] text-lg" />
                  </div>

                  <p className="text-sm sm:text-base text-black/75">
                    “{review.content}”
                  </p>
                  <p className="text-black/50 text-xs">
                    Đăng ngày{" "}
                    {new Date(review.createdAt).toLocaleDateString("vi-VN")}
                  </p>
                </div>

                {review.replies && review.replies.length > 0 && (
                  <div className="border-t border-black/10 pt-3 space-y-2.5">
                    {review.replies.map((rp) => {
                      const rpRole = rp.user?.role;
                      const rpCanDelete =
                        isStaffOrAdmin || (user && rp.userId === user.id);
                      return (
                        <div
                          key={rp.id}
                          className="bg-[#F6F6F6] rounded-xl p-3 text-xs sm:text-sm space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-black">
                                {rp.user?.name || "Người dùng"}
                              </span>
                              {rpRole && ROLE_BADGE[rpRole] && (
                                <span className="px-2 py-0.5 rounded-full bg-black text-white text-[10px]">
                                  {ROLE_BADGE[rpRole]}
                                </span>
                              )}
                            </div>
                            {rpCanDelete && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteReply(review.id, rp.id)
                                }
                                className="text-[11px] underline text-red-600"
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                          <p className="text-black/75">{rp.content}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {replyOpenId === review.id && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Nhập nội dung phản hồi..."
                      className="flex-1 rounded-full border border-black/15 px-3.5 py-2 text-xs outline-none"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={replyLoading}
                      onClick={() => handleSendReply(review.id)}
                      className="rounded-full bg-black px-4 text-xs"
                    >
                      Gửi
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ReviewsContent;
