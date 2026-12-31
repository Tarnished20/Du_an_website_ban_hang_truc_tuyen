import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const compareArrays = (a: unknown[], b: unknown[]) => {
  return a.toString() === b.toString();
};

export const VN_PHONE_REGEX = /^(?:\+84|84|0)[1-9]\d{8}$/;

export function isValidVnPhone(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s.-]/g, "");
  return VN_PHONE_REGEX.test(cleaned);
}

export function formatVND(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString("vi-VN")} ₫`;
}

export function calcDiscountedPrice(
  price: number,
  discount?: { amount?: number; percentage?: number },
): number {
  if (!discount) return price;
  if (discount.percentage && discount.percentage > 0) {
    return Math.round(price - (price * discount.percentage) / 100);
  }
  if (discount.amount && discount.amount > 0) {
    return Math.max(0, price - discount.amount);
  }
  return price;
}
