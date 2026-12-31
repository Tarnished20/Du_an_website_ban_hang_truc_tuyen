"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

interface SliderProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
    "value" | "defaultValue" | "onValueChange"
  > {
  min: number;
  max: number;
  step?: number;
  defaultValue?: [number, number];
  value?: [number, number];
  onValueChange?: (values: [number, number]) => void;
  label?: string;
  formatLabel?: (value: number) => string;
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(
  (
    {
      className,
      min,
      max,
      step = 1,
      defaultValue = [min, max],
      value,
      onValueChange,
      label,
      formatLabel,
      ...props
    },
    ref,
  ) => {
    const [internalValues, setInternalValues] =
      React.useState<[number, number]>(defaultValue);

    const currentValues = value ?? internalValues;

    const handleValueChange = (newValues: number[]) => {
      const pair: [number, number] = [newValues[0], newValues[1]];
      if (!value) {
        setInternalValues(pair);
      }
      onValueChange?.(pair);
    };

    const renderText = (val: number) => {
      if (formatLabel) return formatLabel(val);
      return `${label ?? ""}${val}`;
    };

    return (
      <div className="w-full relative">
        <SliderPrimitive.Root
          ref={ref}
          className={cn(
            "relative flex w-full touch-none select-none items-center",
            className,
          )}
          min={min}
          max={max}
          step={step}
          value={currentValues}
          onValueChange={handleValueChange}
          {...props}
        >
          <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-primary/20">
            <SliderPrimitive.Range className="absolute h-full bg-primary" />
          </SliderPrimitive.Track>

          <div
            className="absolute -translate-x-1/2 -bottom-8 text-xs font-medium px-1 py-1 rounded z-10 whitespace-nowrap"
            style={{
              left: `${((currentValues[0] - min) / (max - min)) * 100}%`,
            }}
          >
            {renderText(currentValues[0])}
          </div>
          <SliderPrimitive.Thumb className="relative block h-4 w-4 rounded-full border border-primary/50 bg-black shadow transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50" />

          <div
            className="absolute -translate-x-1/2 -bottom-8 text-xs font-medium px-1 py-1 rounded z-10 whitespace-nowrap"
            style={{
              left: `${((currentValues[1] - min) / (max - min)) * 100}%`,
            }}
          >
            {renderText(currentValues[1])}
          </div>
          <SliderPrimitive.Thumb className="relative block h-4 w-4 rounded-full border border-primary/50 bg-black shadow transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50" />
        </SliderPrimitive.Root>
      </div>
    );
  },
);

Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
