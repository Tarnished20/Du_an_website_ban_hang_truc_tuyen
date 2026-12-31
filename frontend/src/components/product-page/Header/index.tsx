import React from "react";
import PhotoSection from "./PhotoSection";
import { Product } from "@/types/product.types";
import { integralCF } from "@/styles/fonts";
import { calcDiscountedPrice, cn, formatVND } from "@/lib/utils";
import Rating from "@/components/ui/Rating";
import ColorSelection from "./ColorSelection";
import SizeSelection from "./SizeSelection";
import AddToCardSection from "./AddToCardSection";

const Header = ({ data }: { data: Product }) => {
  const finalPrice = calcDiscountedPrice(data.price, data.discount);
  const hasDiscount =
    data.discount.percentage > 0 || data.discount.amount > 0;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <PhotoSection data={data} />
        </div>
        <div>
          <h1
            className={cn([
              integralCF.className,
              "text-2xl md:text-[40px] md:leading-[48px] mb-3 md:mb-3.5 capitalize",
            ])}
          >
            {data.title}
          </h1>
          <div className="flex items-center mb-3 sm:mb-3.5">
            <Rating
              initialValue={data.rating}
              allowFraction
              SVGclassName="inline-block"
              emptyClassName="fill-gray-50"
              size={25}
              readonly
            />
            <span className="text-black text-xs sm:text-sm ml-[11px] sm:ml-[13px] pb-0.5 sm:pb-0">
              {data.rating.toFixed(1)}
              <span className="text-black/60">/5</span>
              {data.reviewCount !== undefined && (
                <span className="text-black/60 ml-1.5">
                  ({data.reviewCount} đánh giá)
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center flex-wrap gap-2.5 sm:gap-3 mb-5">
            <span className="font-bold text-black text-2xl sm:text-[32px]">
              {formatVND(finalPrice)}
            </span>
            {hasDiscount && (
              <span className="font-bold text-black/40 line-through text-2xl sm:text-[32px]">
                {formatVND(data.price)}
              </span>
            )}
            {data.discount.percentage > 0 ? (
              <span className="font-medium text-[10px] sm:text-xs py-1.5 px-3.5 rounded-full bg-[#FF3333]/10 text-[#FF3333]">
                {`-${data.discount.percentage}%`}
              </span>
            ) : (
              data.discount.amount > 0 && (
                <span className="font-medium text-[10px] sm:text-xs py-1.5 px-3.5 rounded-full bg-[#FF3333]/10 text-[#FF3333]">
                  {`-${formatVND(data.discount.amount)}`}
                </span>
              )
            )}
          </div>
          <p className="text-sm sm:text-base text-black/60 mb-5">
            {data.description ||
              "Chiếc áo thun họa tiết này phù hợp cho mọi dịp. Được làm từ chất liệu vải mềm mại và thoáng khí, sản phẩm mang lại cảm giác thoải mái tối đa cùng phong cách nổi bật."}
          </p>
          <hr className="h-[1px] border-t-black/10 mb-5" />
          <ColorSelection variants={data.variants} />
          <hr className="h-[1px] border-t-black/10 my-5" />
          <SizeSelection variants={data.variants} />
          <hr className="hidden md:block h-[1px] border-t-black/10 my-5" />
          <AddToCardSection data={data} />
        </div>
      </div>
    </>
  );
};

export default Header;
