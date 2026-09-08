import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search, Truck, Stethoscope, FlaskConical, Boxes } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { categoryImage } from "@/lib/categoryImages";
import { getHeroImages } from "@/lib/heroImages";
import { Image } from "@/components/ui/image";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";

export default function Home() {
  const { data: products = [], isLoading } = useProducts();
  const [heroImages, setHeroImages] = React.useState(getHeroImages);
  const [heroIndex, setHeroIndex] = React.useState(0);
  const [visibleSupplyItems, setVisibleSupplyItems] = React.useState(() => new Set());
  const featured = products.filter((p) => p.featured).slice(0, 8);
  const suppliers = [...new Map(products.filter((p) => p.supplier?.id).map((p) => [p.supplier.id, p.supplier])).values()].slice(0, 6);
  const supplyObserver = React.useRef(null);

  React.useEffect(() => {
    const refresh = () => {
      setHeroImages(getHeroImages());
      setHeroIndex(0);
    };
    window.addEventListener("sss-hero-images-updated", refresh);
    return () => window.removeEventListener("sss-hero-images-updated", refresh);
  }, []);

  React.useEffect(() => {
    if (heroImages.length < 2) return undefined;
    const timer = window.setInterval(() => setHeroIndex((index) => (index + 1) % heroImages.length), 5000);
    return () => window.clearInterval(timer);
  }, [heroImages.length]);

  React.useEffect(() => {
    const observedItems = document.querySelectorAll("[data-supply-reveal]");
    if (!("IntersectionObserver" in window)) {
      setVisibleSupplyItems(new Set(CATEGORIES.map((cat) => cat.slug)));
      return undefined;
    }

    supplyObserver.current = new IntersectionObserver((entries) => {
      const newlyVisible = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target.dataset.supplyReveal);
      if (newlyVisible.length) {
        setVisibleSupplyItems((current) => {
          const next = new Set(current);
          newlyVisible.forEach((slug) => next.add(slug));
          return next;
        });
        newlyVisible.forEach((slug) => {
          const item = document.querySelector(`[data-supply-reveal="${slug}"]`);
          if (item) supplyObserver.current?.unobserve(item);
        });
      }
    }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });

    observedItems.forEach((item) => supplyObserver.current.observe(item));
    return () => supplyObserver.current?.disconnect();
  }, []);

  return (
    <div>
      <div className="pointer-events-none fixed inset-0 -z-10 home-atmosphere" aria-hidden="true" />
      <section className="relative isolate min-h-[620px] overflow-hidden border-b border-border bg-primary text-primary-foreground">
        {heroImages.map((image, index) => (
          <div key={image.id} className={`absolute inset-0 -z-10 transition-opacity duration-1000 ${index === heroIndex ? "opacity-100" : "opacity-0"}`}>
            <img src={image.url} alt="" className="h-full w-full object-cover" />
          </div>
        ))}
        <div className="absolute inset-0 -z-[5] bg-slate-950/65" />
        <div className="mx-auto flex min-h-[620px] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl animate-fade-up">
            <div className="flex items-center gap-2 label-caps text-accent">
              <span className="h-px w-8 bg-accent" />
              Surgical And Scientific Solution
            </div>
            <h1 className="mt-4 font-display font-bold text-4xl leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Precision instruments for modern medicine.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-primary-foreground/75">
              Supplying medical, surgical, scientific and hospital essentials with
              reliability and professional service — across hospitals, clinics,
              operating theatres and healthcare institutions.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/products" className="inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors">
                Browse Master Catalogue
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/request-quote" className="inline-flex items-center gap-2 rounded-md border border-primary-foreground/30 bg-primary-foreground/10 px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:border-accent hover:text-accent transition-colors">
                <Search className="h-4 w-4" />
                Request a Quote
              </Link>
            </div>

            <div className="mt-7 grid max-w-lg grid-cols-3 gap-4 sm:gap-6">
              <Stat value="9" label="Product Categories" />
              <Stat value="300+" label="Catalogue Items" />
              <Stat value="B2B" label="Procurement Ready" />
            </div>
          </div>
          <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 gap-2">
            {heroImages.map((image, index) => (
              <button key={image.id} type="button" aria-label={`Show hero slide ${index + 1}`} onClick={() => setHeroIndex(index)} className={`h-2 rounded-full transition-all ${index === heroIndex ? "w-8 bg-accent" : "w-2 bg-primary-foreground/50"}`} />
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <Section eyebrow="Our Product Range" title="Featured products" link={{ to: "/products", label: "View all products" }}>
        {isLoading ? (
          <SkeletonGrid />
        ) : featured.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </Section>

      {suppliers.length > 0 && <Section eyebrow="Our Network" title="Brands & suppliers">
        <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((supplier) => <Link key={supplier.id} to={`/products?supplier=${supplier.id}`} className="group relative flex min-h-28 items-center gap-4 px-5 py-5 text-left transition-colors hover:bg-muted/30">
            <span className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-md bg-white p-2 ring-1 ring-border/60">
              {supplier.logo_url ? <img src={supplier.logo_url} alt={`${supplier.name || supplier.company} logo`} loading="lazy" className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105" /> : <span className="font-display text-lg font-bold text-primary/30">{(supplier.name || supplier.company || "S").slice(0, 1).toUpperCase()}</span>}
            </span>
            <span className="min-w-0"><span className="block font-display text-sm font-semibold text-primary transition-colors group-hover:text-accent">{supplier.name || supplier.company}</span><span className="mt-1 block text-xs text-muted-foreground">View supplier products</span></span>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-border/80 to-transparent" />
          </Link>)}
        </div>
      </Section>}

      {/* WHAT WE SUPPLY — animated horizontal category list */}
      <Section eyebrow="What We Supply" title="A complete healthcare supply range">
        <div className="space-y-5">
          {CATEGORIES.map((cat, i) => (
            <Link
              key={cat.slug}
              to={`/products?category=${cat.slug}`}
              data-supply-reveal={cat.slug}
              className={`group relative grid overflow-hidden border border-white/70 bg-white/75 shadow-[0_12px_40px_rgba(59,19,30,0.08)] backdrop-blur-md transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(59,19,30,0.16)] supply-reveal ${visibleSupplyItems.has(cat.slug) ? "is-visible" : ""} ${i % 2 === 0 ? "from-right" : "from-left"} md:grid-cols-2`}
              style={{ animationDelay: `${Math.min(i * 0.08, 0.4)}s` }}
            >
              <div className={`relative min-h-[220px] overflow-hidden bg-muted sm:min-h-[280px] ${i % 2 === 1 ? "md:order-2" : ""}`}>
                <Image
                  src={categoryImage(cat.slug)}
                  alt={cat.name}
                  className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-110"
                  fittingType="fill"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/75 via-primary/5 to-transparent opacity-80" />
                <span className="absolute bottom-4 left-4 label-caps text-white/75">Supply category {String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className={`flex flex-col justify-center p-6 sm:p-9 ${i % 2 === 1 ? "md:order-1" : ""}`}>
                <div className="label-caps text-accent">Specialised supply</div>
                <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-primary transition-colors group-hover:text-accent sm:text-2xl">
                    {cat.name}
                </h3>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">{cat.tagline}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 label-caps text-accent">
                    Explore range <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* SUPPLY SOLUTIONS */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-2 label-caps text-accent">
                <span className="h-px w-8 bg-accent" />
                Complete Healthcare Supply Solutions
              </div>
              <h2 className="mt-5 font-display font-bold text-3xl lg:text-4xl leading-tight text-balance">
                One source for medical, surgical & hospital supplies.
              </h2>
              <p className="mt-5 text-primary-foreground/60 leading-relaxed max-w-lg">
                Surgical And Scientific Solution provides a comprehensive range of
                medical, surgical, scientific and hospital supplies designed to
                support healthcare professionals, hospitals, clinics and healthcare
                institutions — from patient assessment to sterilization and ward
                essentials.
              </p>
              <Link
                to="/solutions"
                className="mt-8 inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
              >
                Explore our solutions <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <SolutionCard icon={Stethoscope} title="Patient Care" text="Diagnostics, monitoring and patient-care devices." />
              <SolutionCard icon={FlaskConical} title="Sterilization" text="Autoclave, indicators, packaging and chemicals." />
              <SolutionCard icon={Boxes} title="Hospital Essentials" text="Ward, OT and examination day-to-day supplies." />
              <SolutionCard icon={Truck} title="B2B Procurement" text="Quote-driven supply for institutions and distributors." />
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE CATEGORIES strip */}
      <Section eyebrow="Explore Our Categories" title="Find what you need by category">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/products?category=${cat.slug}`}
              className="group flex items-center justify-between rounded-lg border border-border bg-card px-5 py-4 hover:border-accent/60 hover:bg-muted/40 transition-all"
            >
              <div>
                <div className="font-display font-semibold text-sm text-primary group-hover:text-accent transition-colors">
                  {cat.name}
                </div>
                <div className="label-caps text-muted-foreground mt-0.5">
                  {cat.subcategories.length} subcategories
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
            </Link>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-4">
        <div className="rounded-2xl border border-border bg-secondary/50 px-8 py-14 text-center">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-primary text-balance">
            Need a custom supply quote for your institution?
          </h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Tell us what you need — products, specifications, sizes and quantities —
            and our team will prepare a tailored proposal.
          </p>
          <Link
            to="/request-quote"
            className="mt-7 inline-flex items-center gap-2 rounded-md bg-accent px-7 py-3.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
          >
            Request a Quote <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function Section({ eyebrow, title, children, link }) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 label-caps text-accent">
            <span className="h-px w-8 bg-accent" />
            {eyebrow}
          </div>
          <h2 className="mt-3 font-display font-bold text-2xl sm:text-3xl text-primary tracking-tight">
            {title}
          </h2>
        </div>
        {link && (
          <Link to={link.to} className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline shrink-0">
            {link.label} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Stat({ value, label }) {
  return (
    <div>
      <div className="font-display font-bold text-2xl text-primary">{value}</div>
      <div className="label-caps text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

function SolutionCard({ icon: Icon, title, text }) {
  return (
    <div className="rounded-lg border border-primary-foreground/15 bg-primary-foreground/5 p-5">
      <Icon className="h-6 w-6 text-accent" />
      <h3 className="mt-3 font-display font-semibold text-primary-foreground">{title}</h3>
      <p className="mt-1 text-sm text-primary-foreground/55">{text}</p>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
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

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-border py-16 text-center">
      <p className="text-muted-foreground">Products are being added to the catalogue. Check back shortly.</p>
    </div>
  );
}