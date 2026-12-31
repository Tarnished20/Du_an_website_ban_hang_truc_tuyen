"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setInfoMsg(res.message);
      setStep("reset");
    } catch (err: any) {
      setError(err?.message || "Không thể gửi mã OTP");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, otp, newPassword }),
      });
      setInfoMsg(res.message);
      setTimeout(() => router.push("/login"), 1200);
    } catch (err: any) {
      setError(err?.message || "Đặt lại mật khẩu thất bại");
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
          Quên mật khẩu
        </h1>
        <p className="text-sm text-black/60 mb-6">
          {step === "email"
            ? "Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu qua Supabase."
            : `Nhập mã OTP đã gửi tới ${email} và mật khẩu mới của bạn.`}
        </p>

        {step === "email" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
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
              {submitting ? "Đang gửi OTP..." : "Gửi mã OTP"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {infoMsg && (
              <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
                {infoMsg}
              </p>
            )}
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Mã OTP (6 chữ số)
              </label>
              <input
                type="text"
                required
                minLength={6}
                maxLength={8}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-center tracking-widest text-base font-bold outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Mật khẩu mới (tối thiểu 6 ký tự)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
              {submitting ? "Đang cập nhật..." : "Đặt lại mật khẩu"}
            </Button>
          </form>
        )}

        <p className="text-sm text-center text-black/60 mt-6">
          <Link href="/login" className="text-black font-semibold underline">
            Quay lại đăng nhập
          </Link>
        </p>
      </div>
    </main>
  );
}
