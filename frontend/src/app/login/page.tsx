"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      router.push(
        user.role === "ADMIN" || user.role === "STAFF" ? "/admin" : "/profile",
      );
    } catch (err: any) {
      setError(err?.message || "Đăng nhập thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-frame mx-auto px-4 py-12 flex justify-center">
      <div className="w-full max-w-md border border-black/10 rounded-[20px] p-6 sm:p-8 bg-white">
        <h1
          className={cn([
            integralCF.className,
            "text-2xl sm:text-3xl uppercase mb-2",
          ])}
        >
          Đăng nhập
        </h1>
        <p className="text-sm text-black/60 mb-6">
          Đăng nhập để đặt hàng, theo dõi đơn và viết đánh giá sản phẩm.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium">Mật khẩu</label>
              <Link
                href="/forgot-password"
                className="text-xs text-black/70 hover:text-black underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-black h-12 text-sm sm:text-base font-medium"
          >
            {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
        </form>

        <p className="text-sm text-center text-black/60 mt-6">
          Chưa có tài khoản?{" "}
          <Link href="/register" className="text-black font-semibold underline">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </main>
  );
}
