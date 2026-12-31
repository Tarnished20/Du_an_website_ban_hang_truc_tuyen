"use client";

import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { MdKeyboardArrowRight } from "react-icons/md";
import { cn } from "@/lib/utils";

const dressStylesData = [
  { title: "Tất cả phong cách", value: "" },
  { title: "Thường ngày", value: "CASUAL" },
  { title: "Trang trọng", value: "FORMAL" },
  { title: "Dự tiệc", value: "PARTY" },
  { title: "Thể thao", value: "GYM" },
];

const DressStyleSection = ({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (style: string) => void;
}) => {
  return (
    <Accordion type="single" collapsible defaultValue="filter-style">
      <AccordionItem value="filter-style" className="border-none">
        <AccordionTrigger className="text-black font-bold text-xl hover:no-underline p-0 py-0.5">
          Phong cách
        </AccordionTrigger>
        <AccordionContent className="pt-4 pb-0">
          <div className="flex flex-col text-black/60 space-y-0.5">
            {dressStylesData.map((dStyle) => {
              const active = selected === dStyle.value;
              return (
                <button
                  key={dStyle.value || "all"}
                  type="button"
                  onClick={() => onSelect(dStyle.value)}
                  className={cn(
                    "flex items-center justify-between py-2 text-left transition-colors hover:text-black",
                    active && "font-semibold text-black",
                  )}
                >
                  <span>{dStyle.title}</span>
                  <MdKeyboardArrowRight />
                </button>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};

export default DressStyleSection;
