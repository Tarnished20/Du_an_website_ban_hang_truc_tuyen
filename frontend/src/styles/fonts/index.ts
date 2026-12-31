import { Be_Vietnam_Pro, Montserrat } from "next/font/google";

const integralCF = Montserrat({
  subsets: ["vietnamese", "latin"],
  weight: ["800"],
  display: "swap",
  fallback: ["sans-serif"],
  variable: "--font-integralCF",
});

const satoshi = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  fallback: ["sans-serif"],
  variable: "--font-satoshi",
});

export { integralCF, satoshi };