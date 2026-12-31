import React from "react";
import { FooterLinks } from "./footer.types";
import Link from "next/link";

const footerLinksData: FooterLinks[] = [
  {
    id: 1,
    title: "Công ty",
    children: [
      { id: 11, label: "Về chúng tôi", url: "/info/ve-chung-toi" },
      { id: 12, label: "Tính năng", url: "/info/tinh-nang" },
      { id: 13, label: "Dự án", url: "/info/du-an" },
      { id: 14, label: "Tuyển dụng", url: "/info/tuyen-dung" },
    ],
  },
  {
    id: 2,
    title: "Hỗ trợ",
    children: [
      { id: 21, label: "Chăm sóc khách hàng", url: "/info/cham-soc-khach-hang" },
      { id: 22, label: "Thông tin giao hàng", url: "/info/giao-hang" },
      { id: 23, label: "Điều khoản & Điều kiện", url: "/info/dieu-khoan" },
      { id: 24, label: "Chính sách bảo mật", url: "/info/chinh-sach-bao-mat" },
    ],
  },
  {
    id: 3,
    title: "Tài khoản",
    children: [
      { id: 31, label: "Hồ sơ cá nhân", url: "/profile" },
      { id: 32, label: "Quản lý đơn giao", url: "/profile?tab=orders" },
      { id: 33, label: "Đơn hàng", url: "/profile?tab=orders" },
      { id: 34, label: "Thanh toán", url: "/checkout" },
    ],
  },
  {
    id: 4,
    title: "Tài nguyên",
    children: [
      { id: 41, label: "Ebook miễn phí", url: "/info/ebook" },
      { id: 42, label: "Hướng dẫn sử dụng", url: "/info/huong-dan" },
      { id: 43, label: "Blog thời trang", url: "/info/blog" },
      { id: 44, label: "Hỏi đáp (FAQ)", url: "/info/hoi-dap" },
    ],
  },
];

const LinksSection = () => {
  return (
    <>
      {footerLinksData.map((item) => (
        <section className="flex flex-col mt-5" key={item.id}>
          <h3 className="font-medium text-sm md:text-base uppercase tracking-widest mb-6">
            {item.title}
          </h3>
          {item.children.map((link) => (
            <Link
              href={link.url}
              key={link.id}
              className="text-black/60 hover:text-black transition-colors text-sm md:text-base mb-4 w-fit"
            >
              {link.label}
            </Link>
          ))}
        </section>
      ))}
    </>
  );
};

export default LinksSection;
