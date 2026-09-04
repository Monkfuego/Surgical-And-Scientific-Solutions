import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShoppingCart } from "lucide-react";
import { getCategory } from "@/lib/categories";
import { Image } from "@/components/ui/image";
import { useCart } from "@/lib/cartContext";

export default function ProductCard({ product }) {
  const cat = getCategory(product.category);
  const slug = product.slug;
  const { addBuy } = useCart();

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();

    addBuy({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      image: product.image || product.images?.[0]?.image_url || "",
      price: Number(product.base_price || product.price || 0),
      mrp: Number(product.base_price || product.price || 0),
      quantity: 1,
      brand: product.brand || cat?.name || "SSS",
      variationKey: product.subcategory || "default",
    });
  };

  return (
    <Link to={`/products/${slug}`} className="group relative flex flex-col bg-card overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
      <div className="relative aspect-[4/3] bg-muted overflow-hidden">
        {product.image ? (
          <>
            <Image src={product.image} alt={product.name} className="h-full w-full transition-transform duration-500 group-hover:scale-105" fittingType="fill" />
            {product.images?.[1]?.image_url && (
              <Image
                src={product.images[1].image_url}
                alt={`${product.name} alternate view`}
                className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                fittingType="fill"
              />
            )}
          </>
        ) : (
          <div className="h-full w-full grid place-items-center text-muted-foreground/40 label-caps">{cat?.short || "SSS"}</div>
        )}
        <span className="absolute top-3 left-3 label-caps bg-background/90 backdrop-blur px-2 py-1 text-foreground/70">{cat?.short}</span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display font-semibold text-sm text-primary leading-snug line-clamp-2 group-hover:text-accent transition-colors">{product.name}</h3>
        {product.subcategory && <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{product.subcategory}</p>}
        {product.availability === "In Stock" && (
          <span className="mt-2 inline-flex w-fit items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            In Stock
          </span>
        )}
        <div className="mt-auto pt-4 flex items-center justify-between">
          <span className="text-xs font-medium text-foreground/50">{product.pack_size ? `${product.pack_size}` : "\u00A0"}</span>
          <button type="button" onClick={handleAddToCart} className="inline-flex items-center gap-1 rounded-md bg-accent/10 px-2.5 py-1.5 text-[10px] font-semibold text-accent hover:bg-accent hover:text-primary transition-colors">
            <ShoppingCart className="h-3 w-3" /> Add
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs font-semibold text-accent">
          <span>View Product</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </div>
      </div>
    </Link>
  );
}