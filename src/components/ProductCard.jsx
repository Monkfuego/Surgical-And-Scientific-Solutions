import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getCategory } from "@/lib/categories";
import { Image } from "@/components/ui/image";

export default function ProductCard({ product }) {
  const cat = getCategory(product.category);
  const slug = product.slug;

  return (
    <Link
      to={`/products/${slug}`}
      className="group relative flex flex-col rounded-lg border border-border bg-card overflow-hidden hover:border-accent/60 hover:shadow-md transition-all duration-300"
    >
      <div className="relative aspect-[4/3] bg-muted overflow-hidden">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            className="h-full w-full transition-transform duration-500 group-hover:scale-105"
            fittingType="fill"
          />
        ) : (
          <div className="h-full w-full grid place-items-center text-muted-foreground/40 label-caps">
            {cat?.short || "SSS"}
          </div>
        )}
        <span className="absolute top-3 left-3 label-caps bg-background/90 backdrop-blur px-2 py-1 rounded text-foreground/70">
          {cat?.short}
        </span>
        {product.availability === "In Stock" && (
          <span className="absolute top-3 right-3 flex items-center gap-1.5 label-caps bg-primary/90 text-primary-foreground px-2 py-1 rounded">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            In Stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display font-semibold text-sm text-primary leading-snug line-clamp-2 group-hover:text-accent transition-colors">
          {product.name}
        </h3>
        {product.subcategory && (
          <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{product.subcategory}</p>
        )}
        <div className="mt-auto pt-4 flex items-center justify-between">
          <span className="text-xs font-medium text-foreground/50">
            {product.pack_size ? `${product.pack_size}` : "\u00A0"}
          </span>
          <span className="flex items-center gap-1 text-xs font-semibold text-accent">
            View Product
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}