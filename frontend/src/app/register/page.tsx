"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn, isValidVnPhone } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";

export default function RegisterPage() {
  const { register, verifyRegisterOtp } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<"form" | "otp">("form");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
  });
  const [otp, setOtp] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    if (form.phone.trim() && !isValidVnPhone(form.phone)) {
      setError(
        "Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678 hoặc +84912345678).",
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await register(form);
      setInfoMsg(res.message);
      setStep("otp");
    } catch (err: any) {
      setError(err?.message || "Đăng ký thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await verifyRegisterOtp(form.email, otp);
      router.push("/profile");
    } catch (err: any) {
      setError(err?.message || "Mã OTP không hợp lệ");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfoMsg("");
    try {
      const res = await apiFetch<{ message: string }>("/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email: form.email }),
      });
      setInfoMsg(res.message);
    } catch (err: any) {
      setError(err?.message || "Không thể gửi lại OTP");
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
          {step === "form" ? "Đăng ký tài khoản" : "Xác minh Email (OTP)"}
        </h1>
        <p className="text-sm text-black/60 mb-6">
          {step === "form"
            ? "Tạo tài khoản MONOA và xác minh email qua mã OTP Supabase."
            : `Nhập mã OTP 6 chữ số đã được gửi tới email ${form.email}.`}
        </p>

        {step === "form" ? (
          <form onSubmit={handleSubmitForm} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Họ và tên
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Mật khẩu (tối thiểu 6 ký tự)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Số điện thoại (Việt Nam)
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0912345678 hoặc +84912345678"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Địa chỉ giao hàng
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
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
              {submitting ? "Đang gửi mã OTP..." : "Tiếp tục & Nhận mã OTP"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {infoMsg && (
              <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
                {infoMsg}
              </p>
            )}
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Mã xác minh OTP
              </label>
              <input
                type="text"
                required
                minLength={6}
                maxLength={8}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Nhập 6 chữ số"
                className="w-full rounded-xl border border-black/15 px-4 py-3 text-center tracking-widest text-lg font-bold outline-none focus:border-black"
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
              {submitting ? "Đang xác minh..." : "Xác minh & Hoàn tất"}
            </Button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="underline text-black/60 hover:text-black"
              >
                Quay lại sửa thông tin
              </button>
              <button
                type="button"
                onClick={handleResend}
                className="underline font-medium text-black"
              >
                Gửi lại mã OTP
              </button>
            </div>
          </form>
        )}

        <p className="text-sm text-center text-black/60 mt-6">
          Đã có tài khoản?{" "}
          <Link href="/login" className="text-black font-semibold underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </main>
  );
}
