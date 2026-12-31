"use client";

import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

const sizeOptions = ["XS", "S", "M", "L", "XL", "2XL"];

const SizeSection = ({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (size: string) => void;
}) => {
  return (
    <Accordion type="single" collapsible defaultValue="filter-size">
      <AccordionItem value="filter-size" className="border-none">
        <AccordionTrigger className="text-black font-bold text-xl hover:no-underline p-0 py-0.5">
          Kích cỡ
        </AccordionTrigger>
        <AccordionContent className="pt-4 pb-0">
          <div className="flex items-center flex-wrap">
            {sizeOptions.map((size) => {
              const active = selected === size;
              return (
                <button
                  key={size}
                  type="button"
                  className={cn([
                    "bg-[#F0F0F0] m-1 flex items-center justify-center px-4 py-2 text-sm rounded-full max-h-[39px]",
                    active && "bg-black font-medium text-white",
                  ])}
                  onClick={() => onSelect(active ? "" : size)}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};

export default SizeSection;
