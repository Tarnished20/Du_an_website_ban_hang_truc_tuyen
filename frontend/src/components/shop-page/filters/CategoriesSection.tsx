"use client";

import React from "react";
import { MdKeyboardArrowRight } from "react-icons/md";
import { cn } from "@/lib/utils";

type CategoryOption = {
  title: string;
  slug: string;
};

const categoriesData: CategoryOption[] = [
  { title: "Tất cả danh mục", slug: "" },
  { title: "Áo thun", slug: "ao-thun" },
  { title: "Quần short", slug: "quan-short" },
  { title: "Áo sơ mi", slug: "ao-so-mi" },
  { title: "Áo hoodie", slug: "ao-hoodie" },
  { title: "Quần jeans", slug: "quan-jeans" },
];

const CategoriesSection = ({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (slug: string) => void;
}) => {
  return (
    <div className="flex flex-col space-y-0.5 text-black/60">
      {categoriesData.map((category) => {
        const active = selected === category.slug;
        return (
          <button
            key={category.slug || "all"}
            type="button"
            onClick={() => onSelect(category.slug)}
            className={cn(
              "flex items-center justify-between py-2 text-left transition-colors hover:text-black",
              active && "font-semibold text-black",
            )}
          >
            <span>{category.title}</span>
            <MdKeyboardArrowRight />
          </button>
        );
      })}
    </div>
  );
};

export default CategoriesSection;
