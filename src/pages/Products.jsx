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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => setMobileFiltersOpen((open) => !open)} className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent lg:hidden">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>

          <FilterSelect label="Sort" value={sort} onChange={(v) => setParam("sort", v)} options={[
            { value: "relevance", label: "Relevance" }, { value: "price_asc", label: "Price: low to high" }, { value: "price_desc", label: "Price: high to low" }, { value: "name_asc", label: "Name A–Z" }, { value: "name_desc", label: "Name Z–A" }, { value: "newest", label: "Newest" },
          ]} />
          <div className="flex min-w-0 flex-wrap items-center gap-2 lg:hidden">
            <FilterSelect label="Category" value={activeCategory} onChange={(value) => {
              const next = new URLSearchParams(params);
              if (!value || value === "all") next.delete("category"); else next.set("category", value);
              next.delete("sub");
              setParams(next, { replace: true });
            }} options={[{ value: "all", label: "All categories" }, ...CATEGORIES.map((category) => ({ value: category.slug, label: category.short || category.name }))]} />
            <FilterSelect label="Supplier" value={activeSupplier} onChange={(value) => setParam("supplier", value)} options={[{ value: "", label: "All suppliers" }, ...suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name || supplier.company }))]} />
            <FilterSelect label="Availability" value={availability} onChange={setAvailability} options={[{ value: "all", label: "All availability" }, { value: "In Stock", label: "In stock" }, { value: "Made to Order", label: "Made to order" }, { value: "Limited", label: "Limited stock" }]} />
          </div>
          <div className="hidden flex-wrap items-center gap-2 lg:flex">
            <FilterSelect label="Category" value={activeCategory} onChange={(value) => {
              const next = new URLSearchParams(params);
              if (!value || value === "all") next.delete("category"); else next.set("category", value);
              next.delete("sub");
              setParams(next, { replace: true });
            }} options={[{ value: "all", label: "All categories" }, ...CATEGORIES.map((category) => ({ value: category.slug, label: category.short || category.name }))]} />
            <FilterSelect label="Supplier" value={activeSupplier} onChange={(value) => setParam("supplier", value)} options={[{ value: "", label: "All suppliers" }, ...suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name || supplier.company }))]} />
            <FilterSelect label="Availability" value={availability} onChange={setAvailability} options={[{ value: "all", label: "All availability" }, { value: "In Stock", label: "In stock" }, { value: "Made to Order", label: "Made to order" }, { value: "Limited", label: "Limited stock" }]} />
          </div>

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
        <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className={`${mobileFiltersOpen ? "block" : "hidden"} space-y-6 rounded-lg border border-border bg-card p-4 lg:sticky lg:top-28 lg:block lg:self-start lg:border-0 lg:bg-transparent lg:p-0`}>
            <ChipGroup
              label="Category"
              options={[{ value: "all", label: "All categories" }, ...CATEGORIES.map((category) => ({ value: category.slug, label: category.short || category.name }))]}
              value={activeCategory}
              onChange={(value) => {
                const next = new URLSearchParams(params);
                if (!value || value === "all") next.delete("category"); else next.set("category", value);
                next.delete("sub");
                setParams(next, { replace: true });
              }}
            />
            {subcategoryOptions.length > 0 && <ChipGroup label="Subcategory" options={[{ value: "", label: "All subcategories" }, ...subcategoryOptions.map((value) => ({ value, label: value }))]} value={activeSub} onChange={(value) => setParam("sub", value)} />}
            <ChipGroup label="Supplier / brand" options={[{ value: "", label: "All suppliers" }, ...suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name || supplier.company }))]} value={activeSupplier} onChange={(value) => setParam("supplier", value)} />
            <ChipGroup label="Availability" options={[{ value: "all", label: "All availability" }, { value: "In Stock", label: "In stock" }, { value: "Made to Order", label: "Made to order" }, { value: "Limited", label: "Limited stock" }]} value={availability} onChange={setAvailability} />
            <div>
              <p className="label-caps text-muted-foreground">Price range</p>
              <div className="mt-2 flex items-center gap-2">
                <input aria-label="Minimum price" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} placeholder="Min ₹" className="min-w-0 w-1/2 rounded-md border border-input bg-background px-2 py-1.5 text-xs" />
                <input aria-label="Maximum price" value={priceMax} onChange={(e) => setPriceMax(e.target.value)} placeholder="Max ₹" className="min-w-0 w-1/2 rounded-md border border-input bg-background px-2 py-1.5 text-xs" />
              </div>
            </div>
          </aside>

          <div className="min-w-0">
            {activeCatObj && !activeSub && <p className="mb-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">{activeCatObj.description}</p>}
            {isLoading ? (
              <SkeletonGrid />
            ) : filtered.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border py-20 text-center">
                <p className="font-display font-semibold text-primary">No products found</p>
                <p className="mt-1.5 text-sm text-muted-foreground">Try adjusting your filters or search terms.</p>
                {hasFilters && <button onClick={clearAll} className="mt-5 text-sm font-semibold text-accent hover:underline">Clear all filters</button>}
              </div>
            ) : (
              <div className="divide-y divide-border border-y border-border">
                {filtered.map((p) => <ProductCard key={p.id} product={p} list />)}
              </div>
            )}
          </div>
        </div>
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

function ChipGroup({ label, options, value, onChange }) {
  return (
    <div>
      <p className="label-caps text-muted-foreground">{label}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value || "all"}
            type="button"
            onClick={() => onChange(option.value)}
            className={`max-w-full rounded-full border px-2.5 py-1.5 text-left text-xs transition-colors ${value === option.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground/70 hover:border-accent hover:text-primary"}`}
          >
            <span className="block max-w-[13rem] truncate">{option.label}</span>
          </button>
        ))}
      </div>
    </div>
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