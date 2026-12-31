import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import { satoshi } from "@/styles/fonts";
import TopBanner from "@/components/layout/Banner/TopBanner";
import TopNavbar from "@/components/layout/Navbar/TopNavbar";
import Footer from "@/components/layout/Footer";
import HolyLoader from "holy-loader";
import Providers from "./providers";
import ChatbotWidget from "@/components/common/ChatbotWidget";

export const metadata: Metadata = {
  title: "MONOA - Cửa hàng thời trang",
  description: "Khám phá trang phục phù hợp với phong cách của bạn tại MONOA",
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={satoshi.className}>
        <HolyLoader color="#868686" />
        <Providers>
          <TopBanner />
          <TopNavbar />
          {children}
          <ChatbotWidget />
        </Providers>
        <Footer />
      </body>
    </html>
  );
}
