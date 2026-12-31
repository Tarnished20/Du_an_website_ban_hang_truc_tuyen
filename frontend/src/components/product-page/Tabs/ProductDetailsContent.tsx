import React from "react";
import { Product } from "@/types/product.types";
import ProductDetails from "./ProductDetails";

const ProductDetailsContent = ({ product }: { product?: Product }) => {
  return (
    <section>
      <h3 className="text-xl sm:text-2xl font-bold text-black mb-5 sm:mb-6">
        Thông số sản phẩm
      </h3>
      <ProductDetails product={product} />
    </section>
  );
};

export default ProductDetailsContent;
