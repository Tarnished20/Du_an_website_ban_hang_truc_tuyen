"use client";

import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { IoMdCheckmark } from "react-icons/io";
import { cn } from "@/lib/utils";

const colorOptions = [
  { name: "Nâu", code: "bg-[#4F4631]" },
  { name: "Xanh rêu", code: "bg-[#314F4A]" },
  { name: "Xanh navy", code: "bg-[#31344F]" },
  { name: "Xanh lá", code: "bg-green-600" },
  { name: "Đỏ", code: "bg-red-600" },
  { name: "Vàng", code: "bg-yellow-300" },
  { name: "Cam", code: "bg-orange-600" },
  { name: "Xanh dương", code: "bg-blue-600" },
  { name: "Trắng", code: "bg-white" },
  { name: "Đen", code: "bg-black" },
];

const ColorsSection = ({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (colorName: string) => void;
}) => {
  return (
    <Accordion type="single" collapsible defaultValue="filter-colors">
      <AccordionItem value="filter-colors" className="border-none">
        <AccordionTrigger className="text-black font-bold text-xl hover:no-underline p-0 py-0.5">
          Màu sắc
        </AccordionTrigger>
        <AccordionContent className="pt-4 pb-0">
          <div className="flex flex-wrap md:grid grid-cols-5 gap-2.5">
            {colorOptions.map((color) => {
              const isSelected = selected === color.name;
              const isLight =
                color.name === "Trắng" || color.name === "Vàng";
              return (
                <button
                  key={color.name}
                  type="button"
                  title={color.name}
                  className={cn([
                    color.code,
                    "rounded-full w-9 sm:w-10 h-9 sm:h-10 flex items-center justify-center border border-black/20",
                  ])}
                  onClick={() => onSelect(isSelected ? "" : color.name)}
                >
                  {isSelected && (
                    <IoMdCheckmark
                      className={cn(
                        "text-base",
                        isLight ? "text-black" : "text-white",
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};

export default ColorsSection;
