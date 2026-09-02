import React, { useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowRight, Check, Loader2, Package, ShoppingCart } from "lucide-react";
import { getCategory } from "@/lib/categories";
import { categoryImage } from "@/lib/categoryImages";
import { Image } from "@/components/ui/image";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductCard from "@/components/ProductCard";
import EnquiryForm from "@/components/EnquiryForm";
import { useProducts } from "@/hooks/useProducts";
import { useCart } from "@/lib/cartContext";

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: products = [], isLoading } = useProducts();
  const { addBuy } = useCart();

  const product = useMemo(
    () => products.find((p) => p.slug === slug),
    [products, slug]
  );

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
  const img = product.image || categoryImage(product.category);
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const isSterilizable = ["surgical-instruments", "sterilization", "hospital-essentials"].includes(product.category);

  const handleAddToCart = () => {
    addBuy({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      image: product.image || "",
      price: Number(product.base_price || product.price || 0),
      mrp: Number(product.base_price || product.price || 0),
      quantity: 1,
      brand: product.brand || cat?.name || "SSS",
      variationKey: product.subcategory || "default",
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
          <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-border bg-muted">
            <Image src={img} alt={product.name} className="h-full w-full" fittingType="fill" />
            {product.availability === "In Stock" && (
              <span className="absolute top-4 left-4 flex items-center gap-1.5 label-caps bg-primary/90 text-primary-foreground px-2.5 py-1.5 rounded">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                In Stock
              </span>
            )}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-square rounded-md overflow-hidden border border-border bg-muted opacity-60">
                <Image src={img} alt="" className="h-full w-full" fittingType="fill" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="flex items-center gap-2 label-caps text-accent"><span className="h-px w-6 bg-accent" />{cat?.name}</div>
          <h1 className="mt-3 font-display font-bold text-3xl text-primary tracking-tight leading-tight">{product.name}</h1>
          {product.subcategory && <p className="mt-2 text-sm text-muted-foreground">{product.subcategory}</p>}
          {product.short_description && <p className="mt-4 text-foreground/80 leading-relaxed">{product.short_description}</p>}

          <div className="mt-6 rounded-lg border border-border divide-y divide-border">
            <FactRow label="Category" value={cat?.name} />
            {product.subcategory && <FactRow label="Subcategory" value={product.subcategory} />}
            {product.pack_size && <FactRow label="Pack Size" value={product.pack_size} />}
            {product.unit && <FactRow label="Unit" value={product.unit} />}
            <FactRow label="Availability" value={product.availability} highlight />
          </div>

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
            <SectionTitle eyebrow="Complementary" title="You May Also Need" />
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