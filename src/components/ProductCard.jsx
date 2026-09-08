import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShoppingCart } from "lucide-react";
import { getCategory } from "@/lib/categories";
import { Image } from "@/components/ui/image";
import { useCart } from "@/lib/cartContext";

const getPrice = (product) => ({
  mrp: Number(product.mrp_price ?? product.variants?.map((variant) => variant.mrp_price ?? variant.mrp).filter(Boolean).sort((a, b) => a - b)[0] ?? product.base_price ?? product.price ?? 0),
  selling: Number(product.selling_price ?? product.variants?.map((variant) => variant.selling_price ?? variant.price).filter(Boolean).sort((a, b) => a - b)[0] ?? product.base_price ?? product.price ?? 0),
});

const discountPercent = (mrp, selling) => mrp > selling && mrp > 0 ? Math.round(((mrp - selling) / mrp) * 100) : 0;

export default function ProductCard({ product, list = false }) {
  const cat = getCategory(product.category);
  const slug = product.slug;
  const { addBuy } = useCart();

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const prices = getPrice(product);
    addBuy({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      image: product.image || product.images?.[0]?.image_url || "",
      price: prices.selling,
      mrp: prices.mrp,
      quantity: 1,
      brand: product.brand || cat?.name || "SSS",
      variationKey: product.subcategory || "default",
    });
  };

  return (
    <Link to={`/products/${slug}`} className={`group relative flex ${list ? "flex-col gap-4 py-5 sm:flex-row sm:gap-6" : "flex-col"} bg-card overflow-hidden transition-colors hover:bg-muted/30`}>
      <div className={`relative ${list ? "h-48 w-full shrink-0 sm:h-36 sm:w-52" : "aspect-[4/3] w-full"} bg-muted overflow-hidden`}>
        {product.image ? (
          <>
            <Image src={product.image} alt={product.name} className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]" fittingType="contain" />
            {product.images?.[1]?.image_url && (
              <Image
                src={product.images[1].image_url}
                alt={`${product.name} alternate view`}
                className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                fittingType="contain"
              />
            )}
          </>
        ) : (
          <div className="h-full w-full grid place-items-center text-muted-foreground/40 label-caps">{cat?.short || "SSS"}</div>
        )}
        <span className="absolute top-3 left-3 label-caps bg-background/90 backdrop-blur px-2 py-1 text-foreground/70">{cat?.short}</span>
      </div>

      <div className={`flex flex-1 flex-col ${list ? "min-w-0 py-1 pr-2" : "p-4"}`}>
        <h3 className="font-display font-semibold text-sm text-primary leading-snug line-clamp-2 group-hover:text-accent transition-colors">{product.name}</h3>
        {product.subcategory && <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{product.subcategory}</p>}
        {list && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{product.short_description || "Professional healthcare supply for hospitals, clinics and institutions."}</p>}
        {list && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>{cat?.name || product.category}</span>{product.supplier?.name && <span>Supplier: {product.supplier.name}</span>}{product.attributes?.slice?.(0, 2).map((attr) => <span key={attr.name}>{attr.name}: {attr.value}</span>)}</div>}
        {product.availability === "In Stock" && (
          <span className="mt-2 inline-flex w-fit items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            In Stock
          </span>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <PriceDisplay product={product} />
          <button type="button" onClick={handleAddToCart} className="inline-flex items-center gap-1 rounded-md bg-accent/10 px-2.5 py-1.5 text-[10px] font-semibold text-accent hover:bg-accent hover:text-primary transition-colors">
            <ShoppingCart className="h-3 w-3" /> {list ? "Add to quote/cart" : "Add"}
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

function PriceDisplay({ product }) {
  const { mrp, selling } = getPrice(product);
  const discount = discountPercent(mrp, selling);
  if (!selling) return <span className="text-sm font-semibold text-primary">Quote on request</span>;
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-sm">
      <strong className="text-primary">₹{selling.toLocaleString("en-IN")}</strong>
      {discount > 0 && <><span className="text-xs text-muted-foreground line-through">₹{mrp.toLocaleString("en-IN")}</span><span className="text-[10px] font-bold text-emerald-700">{discount}% less</span></>}
      {product.pack_size ? <span className="text-xs font-normal text-muted-foreground">· {product.pack_size}</span> : null}
    </span>
  );
}