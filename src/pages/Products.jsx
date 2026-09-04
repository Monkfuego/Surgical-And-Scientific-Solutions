import React, { useMemo, useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, getCategory } from "@/lib/categories";
import ProductCard from "@/components/ProductCard";
import Breadcrumbs from "@/components/Breadcrumbs";
import { useProducts } from "@/hooks/useProducts";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const { data: products = [], isLoading } = useProducts();

  const q = params.get("q") || "";
  const activeCategory = params.get("category") || "all";
  const activeSub = params.get("sub") || "";
  const activeSupplier = params.get("supplier") || "";
  const sort = params.get("sort") || "relevance";

  const [search, setSearch] = useState(q);
  const [availability, setAvailability] = useState("all");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");

  useEffect(() => setSearch(q), [q]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const activeCatObj = getCategory(activeCategory);
  const subcategoryOptions = activeCatObj?.subcategories || [];

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== "all" && p.category !== activeCategory) return false;
      if (activeSub && p.subcategory !== activeSub) return false;
      if (availability !== "all" && p.availability !== availability) return false;
      if (activeSupplier && p.supplier?.id !== activeSupplier) return false;
      const price = Number(p.base_price || p.price || 0);
      if (priceMin && price < Number(priceMin)) return false;
      if (priceMax && price > Number(priceMax)) return false;
      if (query) {
        const hay = `${p.name} ${p.subcategory || ""} ${p.category} ${p.short_description || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sort === "price_asc") return Number(a.base_price || a.price || 0) - Number(b.base_price || b.price || 0);
      if (sort === "price_desc") return Number(b.base_price || b.price || 0) - Number(a.base_price || a.price || 0);
      if (sort === "name_asc") return a.name.localeCompare(b.name);
      if (sort === "name_desc") return b.name.localeCompare(a.name);
      if (sort === "newest") return String(b.created_at || "").localeCompare(String(a.created_at || ""));
      return 0;
    });
  }, [products, activeCategory, activeSub, activeSupplier, availability, q, priceMin, priceMax, sort]);

  const submitSearch = (e) => {
    e.preventDefault();
    setParam("q", search.trim());
  };

  const clearAll = () => {
    setParams({}, { replace: true });
    setSearch("");
    setAvailability("all"); setPriceMin(""); setPriceMax("");
  };

  const hasFilters = activeCategory !== "all" || activeSub || activeSupplier || q || availability !== "all" || priceMin || priceMax || sort !== "relevance";
  const suppliers = [...new Map(products.filter((p) => p.supplier?.id).map((p) => [p.supplier.id, p.supplier])).values()];

  return (
    <div>
      {/* Page header */}
      <div className="border-b border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Products", to: "/products" },
              ...(activeCatObj ? [{ label: activeCatObj.name }] : []),
            ]}
          />
          <h1 className="mt-4 font-display font-bold text-3xl sm:text-4xl text-primary tracking-tight">
            Medical & Surgical Products
          </h1>
          <p className="mt-2 text-muted-foreground max-w-2xl">
            Explore our range of medical, surgical, scientific and hospital supplies.
          </p>

          {/* Search */}
          <form onSubmit={submitSearch} className="mt-6 flex items-center gap-2 rounded-lg border border-input bg-background px-4 py-3 max-w-2xl">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products — e.g. forceps, BP machine, autoclave…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
            />
            {search && (
              <button type="button" onClick={() => { setSearch(""); setParam("q", ""); }} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
            <button type="submit" className="text-sm font-semibold text-accent hover:underline">
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Sticky filter utility belt */}
      <div className="sticky top-16 z-30 bg-background/95 backdrop-blur-md border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-3 flex items-center gap-3 overflow-x-auto">
          <span className="flex items-center gap-1.5 label-caps text-muted-foreground shrink-0">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </span>

          <FilterSelect
            label="Category"
            value={activeCategory}
            onChange={(v) => {
              const next = new URLSearchParams(params);
              if (!v || v === "all") next.delete("category"); else next.set("category", v);
              next.delete("sub");
              setParams(next, { replace: true });
            }}
            options={[{ value: "all", label: "All Categories" }, ...CATEGORIES.map((c) => ({ value: c.slug, label: c.short }))]}
          />
          <FilterSelect label="Supplier / Brand" value={activeSupplier} onChange={(v) => setParam("supplier", v)} options={[{ value: "", label: "All Suppliers" }, ...suppliers.map((s) => ({ value: s.id, label: s.name || s.company }))]} />

          {subcategoryOptions.length > 0 && (
            <FilterSelect
              label="Subcategory"
              value={activeSub}
              onChange={(v) => setParam("sub", v)}
              options={[{ value: "", label: "All Subcategories" }, ...subcategoryOptions.map((s) => ({ value: s, label: s }))]}
            />
          )}
            <div className="flex items-center gap-1 shrink-0">
              <input aria-label="Minimum price" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} placeholder="Min ₹" className="w-20 rounded-md border border-input bg-background px-2 py-1.5 text-xs" />
              <input aria-label="Maximum price" value={priceMax} onChange={(e) => setPriceMax(e.target.value)} placeholder="Max ₹" className="w-20 rounded-md border border-input bg-background px-2 py-1.5 text-xs" />
            </div>
            <FilterSelect label="Sort" value={sort} onChange={(v) => setParam("sort", v)} options={[
              { value: "relevance", label: "Relevance" }, { value: "price_asc", label: "Price: low to high" }, { value: "price_desc", label: "Price: high to low" }, { value: "name_asc", label: "Name A–Z" }, { value: "name_desc", label: "Name Z–A" }, { value: "newest", label: "Newest" },
            ]} />

          <FilterSelect
            label="Availability"
            value={availability}
            onChange={setAvailability}
            options={[
              { value: "all", label: "All Availability" },
              { value: "In Stock", label: "In Stock" },
              { value: "Made to Order", label: "Made to Order" },
              { value: "Limited", label: "Limited Stock" },
            ]}
          />

          {hasFilters && (
            <button
              onClick={clearAll}
              className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-destructive hover:underline"
            >
              <X className="h-3 w-3" /> Clear all
            </button>
          )}

          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
          </span>
        </div>
      </div>

      {/* Results */}
      <div className="mx-auto max-w-7xl px-6 py-10">
        {activeCatObj && !activeSub && (
          <p className="mb-6 text-sm text-muted-foreground max-w-3xl leading-relaxed">
            {activeCatObj.description}
          </p>
        )}

        {isLoading ? (
          <SkeletonGrid />
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-20 text-center">
            <p className="font-display font-semibold text-primary">No products found</p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Try adjusting your filters or search terms.
            </p>
            {hasFilters && (
              <button onClick={clearAll} className="mt-5 text-sm font-semibold text-accent hover:underline">
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} list />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="shrink-0 flex items-center gap-2">
      <span className="label-caps text-muted-foreground hidden sm:inline">{label}</span>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none rounded-md border border-input bg-background pl-3 pr-8 py-1.5 text-xs font-medium text-foreground outline-none focus:border-accent cursor-pointer"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground text-[10px]">▾</span>
      </div>
    </label>
  );
}

function SkeletonGrid() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="aspect-[4/3] bg-muted animate-pulse" />
          <div className="p-4 space-y-2">
            <div className="h-3 w-3/4 bg-muted rounded animate-pulse" />
            <div className="h-2.5 w-1/2 bg-muted rounded animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}