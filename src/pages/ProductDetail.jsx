import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowRight, Check, Loader2, Package, ShoppingCart } from "lucide-react";
import { getCategory } from "@/lib/categories";
import { categoryImage } from "@/lib/categoryImages";
import ProductGallery from "@/components/ProductGallery";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductCard from "@/components/ProductCard";
import EnquiryForm from "@/components/EnquiryForm";
import { useProducts } from "@/hooks/useProducts";
import { useCart } from "@/lib/cartContext";

const attributeEntries = (attributes) => {
  if (Array.isArray(attributes)) {
    return attributes
      .map((item) => [String(item?.name || "").toLowerCase(), String(item?.value || "").toLowerCase()])
      .filter(([name, value]) => name && value);
  }
  return Object.entries(attributes || {})
    .map(([name, value]) => [name.toLowerCase(), String(value).toLowerCase()])
    .filter(([name, value]) => name && value);
};

const priceValues = (product, variant) => {
  const mrp = Number(variant?.mrp_price ?? variant?.mrp ?? product.mrp_price ?? product.base_price ?? product.price ?? 0);
  const selling = Number(variant?.selling_price ?? variant?.price ?? product.selling_price ?? product.base_price ?? product.price ?? 0);
  return { mrp, selling, discount: mrp > selling && mrp > 0 ? Math.round(((mrp - selling) / mrp) * 100) : 0 };
};

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: products = [], isLoading } = useProducts();
  const { addBuy } = useCart();

  const product = useMemo(
    () => products.find((p) => p.slug === slug),
    [products, slug]
  );
  const [selectedVariant, setSelectedVariant] = useState(product?.variants?.[0] || null);
  useEffect(() => {
    setSelectedVariant(product?.has_variants ? (product.variants?.[0] || null) : null);
  }, [product]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-32 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-32 text-center">
        <h1 className="font-display font-bold text-2xl text-primary">Product not found</h1>
        <p className="mt-2 text-muted-foreground">This product may have been moved or is no longer listed.</p>
        <Link to="/products" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
          ← Back to catalogue
        </Link>
      </div>
    );
  }

  const cat = getCategory(product.category);
  const galleryImages = (
    product.images?.map((item) => item.image_url || item.url).filter(Boolean)
  ) || [];
  const activeImage = selectedVariant?.image || product.image;
  if (selectedVariant?.image && !galleryImages.includes(selectedVariant.image)) galleryImages.unshift(selectedVariant.image);
  const img = galleryImages[0] || activeImage || categoryImage(product.category);
  if (!galleryImages.length) galleryImages.push(img);
  const isSterilizable = ["surgical-instruments", "sterilization", "hospital-essentials"].includes(product.category);
  const productAttributes = new Map(attributeEntries(product.attributes));
  const related = products
    .filter((p) => p.id !== product.id)
    .map((p) => {
      const matchingAttributes = attributeEntries(p.attributes).filter(([name, value]) => productAttributes.get(name) === value).length;
      const score = (p.category === product.category ? 4 : 0)
        + (p.subcategory && p.subcategory === product.subcategory ? 3 : 0)
        + (p.supplier?.id && p.supplier?.id === product.supplier?.id ? 2 : 0)
        + matchingAttributes;
      return { p, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score).slice(0, 4).map(({ p }) => p);

  const handleAddToCart = () => {
    const prices = priceValues(product, selectedVariant);
    addBuy({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      image: selectedVariant?.image || product.image || galleryImages[0] || "",
      price: prices.selling,
      mrp: prices.mrp,
      quantity: 1,
      brand: product.brand || cat?.name || "SSS",
      variationKey: selectedVariant?.sku || product.subcategory || "default",
    });
  };

  return (
    <div>
      <div className="border-b border-border bg-secondary/30">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Products", to: "/products" }, ...(cat ? [{ label: cat.name, to: `/products?category=${cat.slug}` }] : []), { label: product.name }]} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-10 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <ProductGallery
            images={galleryImages}
            alt={product.name}
            badge={
              (selectedVariant?.availability || product.availability) === "In Stock" ? (
                <span className="absolute top-4 left-4 flex items-center gap-1.5 label-caps bg-primary/90 text-primary-foreground px-2.5 py-1.5 rounded">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  In Stock
                </span>
              ) : null
            }
          />
        </div>

        <div className="lg:col-span-5">
          <div className="flex items-center gap-2 label-caps text-accent"><span className="h-px w-6 bg-accent" />{cat?.name}</div>
          <h1 className="mt-3 font-display font-bold text-3xl text-primary tracking-tight leading-tight">{product.name}</h1>
          {product.subcategory && <p className="mt-2 text-sm text-muted-foreground">{product.subcategory}</p>}
          {product.short_description && <p className="mt-4 text-foreground/80 leading-relaxed">{product.short_description}</p>}
          {product.has_variants && product.variants?.length > 0 && (
            <div className="mt-5 rounded-lg border border-border bg-secondary/30 p-4">
              <p className="label-caps text-muted-foreground">Select variant</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.variants.map((variant, index) => (
                  <button type="button" key={variant.sku || index} onClick={() => setSelectedVariant(variant)} className={`rounded-md border px-3 py-2 text-xs ${selectedVariant === variant ? "border-accent bg-accent/10 text-primary" : "border-border bg-background"}`}>
                    {Object.entries(variant.attributes || {}).map(([key, value]) => `${key}: ${value}`).join(" · ") || variant.sku || `Option ${index + 1}`}
                  </button>
                ))}
              </div>
              {selectedVariant && <p className="mt-3 text-xs text-muted-foreground">SKU {selectedVariant.sku || "—"} · {selectedVariant.availability || "—"} · {selectedVariant.stock ?? 0} available</p>}
            </div>
          )}

          <div className="mt-6 rounded-lg border border-border divide-y divide-border">
            <FactRow label="Category" value={cat?.name} />
            {product.subcategory && <FactRow label="Subcategory" value={product.subcategory} />}
            {product.pack_size && <FactRow label="Pack Size" value={product.pack_size} />}
            {product.unit && <FactRow label="Unit" value={product.unit} />}
            <FactRow label="SKU" value={selectedVariant?.sku || product.supplier_sku} />
            <PriceFactRow product={product} variant={selectedVariant} />
            <FactRow label="Availability" value={selectedVariant?.availability || product.availability} highlight />
          </div>
          {product.pricing_tiers?.length > 0 && (
            <div className="mt-4 rounded-lg border border-accent/30 bg-accent/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Bulk pricing</p>
              <p className="mt-1 text-xs text-muted-foreground">Unlock better SSS prices at these quantity levels.</p>
              <div className="mt-3 space-y-2">
                {product.pricing_tiers.map((tier) => (
                  <div key={`${tier.min_qty}-${tier.max_qty || "plus"}`} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-muted-foreground">{tier.min_qty}{tier.max_qty ? `–${tier.max_qty}` : "+"} units</span>
                    <strong className="text-primary">₹{Number(tier.price).toLocaleString("en-IN")}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button onClick={handleAddToCart} className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
              <ShoppingCart className="h-4 w-4" /> Add to cart
            </button>
            <Link to="/request-quote" className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-accent px-6 py-3.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors">
              Request Quote <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">Interested in this product? Tell us what you need and our team will get back to you.</p>
        </div>
      </div>

      {/* Description + Specifications */}
      <div className="border-t border-border">
        <div className="mx-auto max-w-7xl px-6 py-12 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <SectionTitle eyebrow="Overview" title="Product Description" />
            <div className="mt-5 text-foreground/80 leading-relaxed space-y-4">
              {product.full_description ? (
                <p>{product.full_description}</p>
              ) : (
                <p>
                  {product.name} is part of the SSS {cat?.name} range — supplied to
                  hospitals, clinics and healthcare institutions with professional
                  service and reliable availability. Contact us for specifications,
                  sizes, variants and bulk pricing.
                </p>
              )}
            </div>

            {/* Packaging */}
            {(product.pack_size || product.unit) && (
              <div className="mt-8 rounded-lg border border-border bg-secondary/30 p-5">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-accent" />
                  <h3 className="font-display font-semibold text-sm text-primary">Packaging</h3>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {product.pack_size && <span>Available pack: {product.pack_size}</span>}
                  {product.pack_size && product.unit && " · "}
                  {product.unit && <span>Unit: {product.unit}</span>}
                </p>
              </div>
            )}
          </div>

          {/* Specifications table */}
          <div className="lg:col-span-5">
            <SectionTitle eyebrow="Technical" title="Specifications" />
            <div className="mt-5 rounded-lg border border-border overflow-hidden">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-border">
                  <SpecRow label="Type" value={product.subcategory || "—"} />
                  <SpecRow label="Category" value={cat?.name || "—"} />
                  {product.specifications && product.specifications.length > 0 ? (
                    product.specifications.map((s, i) => (
                      <SpecRow key={i} label={s.label} value={s.value} />
                    ))
                  ) : (
                    <>
                      <SpecRow label="Material" value="As specified" />
                      <SpecRow label="Application" value="Medical / Hospital" />
                      <SpecRow label="Sterilization" value="Autoclavable (where applicable)" />
                      <SpecRow label="Size" value="Multiple variants available" />
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Sterilization protocol (relevant categories) */}
      {isSterilizable && (
        <div className="border-t border-border bg-secondary/30">
          <div className="mx-auto max-w-7xl px-6 py-12">
            <SectionTitle eyebrow="Compatibility" title="Sterilization Protocol" />
            <p className="mt-3 text-sm text-muted-foreground max-w-2xl">
              This product is compatible with standard sterile-processing methods.
              Confirm the recommended cycle for your specific variant.
            </p>
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Autoclave / Steam", ok: true },
                { label: "EO (Ethylene Oxide)", ok: true },
                { label: "Gamma Radiation", ok: true },
                { label: "Chemical Disinfection", ok: true },
              ].map((s) => (
                <div key={s.label} className="rounded-lg border border-border bg-card p-4 flex items-start gap-2.5">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-accent/15 text-accent shrink-0">
                    {s.ok ? <Check className="h-3.5 w-3.5" /> : <span className="text-xs">×</span>}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-primary leading-tight">{s.label}</div>
                    <div className="label-caps text-emerald-600 mt-0.5">Compatible</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Enquiry */}
      <div className="border-t border-border">
        <div className="mx-auto max-w-3xl px-6 py-14">
          <div className="text-center">
            <SectionTitle eyebrow="Enquire" title="Request a quote for this product" center />
            <p className="mt-3 text-sm text-muted-foreground">
              Tell us your requirements — sizes, quantities, delivery timeline — and our team will respond.
            </p>
          </div>
          <div className="mt-8 rounded-xl border border-border bg-card p-6 sm:p-8">
            <EnquiryForm product={product.name} source={`product:${product.slug}`} />
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <div className="border-t border-border bg-secondary/30">
          <div className="mx-auto max-w-7xl px-6 py-14">
            <SectionTitle eyebrow="Similar Products" title="You May Also Need" />
            <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PriceFactRow({ product, variant }) {
  const { mrp, selling, discount } = priceValues(product, variant);
  if (!selling) return <FactRow label="Price" value="Quote on request" />;
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <span className="text-sm text-muted-foreground">Price</span>
      <span className="flex flex-wrap items-center justify-end gap-2 text-sm">
        <strong className="text-primary">₹{selling.toLocaleString("en-IN")}</strong>
        {discount > 0 && <><span className="text-muted-foreground line-through">₹{mrp.toLocaleString("en-IN")}</span><span className="font-semibold text-emerald-700">{discount}% less</span></>}
      </span>
    </div>
  );
}

function SectionTitle({ eyebrow, title, center }) {
  return (
    <div className={center ? "text-center" : ""}>
      <div className={`flex items-center gap-2 label-caps text-accent ${center ? "justify-center" : ""}`}>
        <span className="h-px w-6 bg-accent" />
        {eyebrow}
      </div>
      <h2 className="mt-2 font-display font-bold text-xl sm:text-2xl text-primary tracking-tight">{title}</h2>
    </div>
  );
}

function FactRow({ label, value, highlight }) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="label-caps text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium ${highlight ? "text-emerald-600" : "text-primary"}`}>{value || "—"}</span>
    </div>
  );
}

function SpecRow({ label, value }) {
  return (
    <tr className="hover:bg-muted/40 transition-colors">
      <td className="px-4 py-3 label-caps text-muted-foreground align-top w-2/5">{label}</td>
      <td className="px-4 py-3 text-foreground font-medium">{value}</td>
    </tr>
  );
}