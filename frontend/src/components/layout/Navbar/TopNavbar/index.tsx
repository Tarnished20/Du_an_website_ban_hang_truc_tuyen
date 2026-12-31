"use client";

import { cn } from "@/lib/utils";
import { integralCF } from "@/styles/fonts";
import Link from "next/link";
import React, { useState } from "react";
import { NavMenu } from "../navbar.types";
import { MenuList } from "./MenuList";
import {
  NavigationMenu,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { MenuItem } from "./MenuItem";
import Image from "next/image";
import InputGroup from "@/components/ui/input-group";
import ResTopNavbar from "./ResTopNavbar";
import CartBtn from "./CartBtn";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const data: NavMenu = [
  {
    id: 1,
    label: "Cửa hàng",
    type: "MenuList",
    children: [
      {
        id: 11,
        label: "Áo thun",
        url: "/shop?category=ao-thun",
        description: "Áo thun cotton thoáng mát, thiết kế đa dạng",
      },
      {
        id: 12,
        label: "Áo sơ mi",
        url: "/shop?category=ao-so-mi",
        description: "Phong cách thanh lịch cho đi làm và dạo phố",
      },
      {
        id: 13,
        label: "Quần jeans",
        url: "/shop?category=quan-jeans",
        description: "Nhiều dáng quần co giãn bền đẹp, tôn dáng",
      },
      {
        id: 14,
        label: "Quần short & Hoodie",
        url: "/shop?category=quan-short",
        description: "Năng động, thoải mái cho mọi hoạt động hàng ngày",
      },
    ],
  },
  {
    id: 2,
    type: "MenuItem",
    label: "Giảm giá",
    url: "/shop?onSale=true",
    children: [],
  },
  {
    id: 3,
    type: "MenuItem",
    label: "Hàng mới về",
    url: "/shop?isNewArrival=true",
    children: [],
  },
  {
    id: 4,
    type: "MenuItem",
    label: "Tất cả sản phẩm",
    url: "/shop",
    children: [],
  },
];

const TopNavbar = () => {
  const [searchValue, setSearchValue] = useState("");
  const router = useRouter();
  const { user } = useAuth();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchValue.trim();
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <nav className="sticky top-0 bg-white z-20 border-b border-black/5">
      <div className="flex relative max-w-frame mx-auto items-center justify-between md:justify-start py-5 md:py-6 px-4 xl:px-0">
        <div className="flex items-center">
          <div className="block md:hidden mr-4">
            <ResTopNavbar data={data} />
          </div>
          <Link
            href="/"
            className={cn([
              integralCF.className,
              "text-2xl lg:text-[32px] mb-1 mr-3 lg:mr-10",
            ])}
          >
            MONOA
          </Link>
        </div>
        <NavigationMenu className="hidden md:flex mr-2 lg:mr-7">
          <NavigationMenuList>
            {data.map((item) => (
              <React.Fragment key={item.id}>
                {item.type === "MenuItem" && (
                  <MenuItem label={item.label} url={item.url} />
                )}
                {item.type === "MenuList" && (
                  <MenuList data={item.children} label={item.label} />
                )}
              </React.Fragment>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 mr-3 lg:mr-10"
        >
          <InputGroup className="bg-[#F0F0F0] w-full">
            <InputGroup.Text>
              <button type="submit" aria-label="Tìm kiếm">
                <Image
                  priority
                  src="/icons/search.svg"
                  height={20}
                  width={20}
                  alt="tìm kiếm"
                  className="min-w-5 min-h-5"
                />
              </button>
            </InputGroup.Text>
            <InputGroup.Input
              type="search"
              name="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Tìm kiếm sản phẩm..."
              className="bg-transparent placeholder:text-black/40"
            />
          </InputGroup>
        </form>
        <div className="flex items-center space-x-2">
          <Link href="/search" className="block md:hidden mr-[6px] p-1">
            <Image
              priority
              src="/icons/search-black.svg"
              height={100}
              width={100}
              alt="tìm kiếm"
              className="max-w-[22px] max-h-[22px]"
            />
          </Link>
          <CartBtn />
          {(user?.role === "ADMIN" || user?.role === "STAFF") && (
            <Link
              href="/admin"
              className="hidden sm:inline-block text-xs font-medium px-3 py-1.5 rounded-full bg-black text-white hover:bg-black/80"
            >
              {user.role === "ADMIN" ? "Quản trị" : "Bán hàng"}
            </Link>
          )}
          <Link
            href={user ? "/profile" : "/login"}
            className="flex items-center gap-1.5 p-1"
            title={user ? `Tài khoản: ${user.name}` : "Đăng nhập"}
          >
            <Image
              priority
              src="/icons/user.svg"
              height={100}
              width={100}
              alt="tài khoản"
              className="max-w-[22px] max-h-[22px]"
            />
            {user && (
              <span className="hidden lg:inline text-sm font-medium max-w-[110px] truncate">
                {user.name}
              </span>
            )}
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default TopNavbar;
