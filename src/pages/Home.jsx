import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search, ShieldCheck, Truck, Stethoscope, FlaskConical, Boxes } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { HERO_IMAGE } from "@/lib/categoryImages";
import { categoryImage } from "@/lib/categoryImages";
import { Image } from "@/components/ui/image";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";

export default function Home() {
  const { data: products = [], isLoading } = useProducts();
  const featured = products.filter((p) => p.featured).slice(0, 8);
  const showcase = featured.length ? featured : products.slice(0, 8);

  return (
    <div>
      {/* HERO */}
      <section className="relative border-b border-border bg-secondary/40 overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-6 py-8 lg:min-h-[calc(100vh-7rem)] lg:grid-cols-12 lg:gap-8 lg:py-8">
          <div className="lg:col-span-7 animate-fade-up">
            <div className="flex items-center gap-2 label-caps text-accent">
              <span className="h-px w-8 bg-accent" />
              Surgical And Scientific Solution
            </div>
            <h1 className="mt-4 font-display font-bold text-primary text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight text-balance">
              Precision instruments for modern medicine.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-xl leading-relaxed">
              Supplying medical, surgical, scientific and hospital essentials with
              reliability and professional service — across hospitals, clinics,
              operating theatres and healthcare institutions.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Browse Master Catalogue
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/request-quote"
                className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-6 py-3.5 text-sm font-semibold text-primary hover:border-accent hover:text-accent transition-colors"
              >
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

          <div className="lg:col-span-5 animate-fade-up lg:justify-self-end" style={{ animationDelay: "0.1s" }}>
            <div className="relative max-w-[520px] w-full">
              <div className="absolute -inset-4 bg-gradient-to-tr from-accent/10 to-transparent rounded-2xl blur-2xl" />
              <div className="relative aspect-[4/5] max-h-[420px] rounded-xl overflow-hidden border border-border shadow-xl lg:max-h-[390px]">
                <Image src={HERO_IMAGE} alt="Surgical instrument detail" className="h-full w-full" fittingType="fill" />
              </div>
              <div className="absolute -bottom-4 -left-4 hidden sm:flex items-center gap-2 rounded-lg bg-background border border-border shadow-lg px-4 py-3">
                <ShieldCheck className="h-5 w-5 text-accent" />
                <div>
                  <div className="text-xs font-semibold text-primary">Sterile-processed</div>
                  <div className="label-caps text-muted-foreground">Quality assured</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT WE SUPPLY — category cards */}
      <Section eyebrow="What We Supply" title="A complete healthcare supply range">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((cat, i) => (
            <Link
              key={cat.slug}
              to={`/products?category=${cat.slug}`}
              className="group relative flex flex-col rounded-lg border border-border bg-card overflow-hidden hover:border-accent/60 hover:shadow-md transition-all duration-300 animate-fade-up"
              style={{ animationDelay: `${i * 0.04}s` }}
            >
              <div className="relative aspect-[4/3] bg-muted overflow-hidden">
                <Image
                  src={categoryImage(cat.slug)}
                  alt={cat.name}
                  className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  fittingType="fill"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="p-4">
                <h3 className="font-display font-semibold text-sm text-primary group-hover:text-accent transition-colors leading-snug">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{cat.tagline}</p>
                <span className="mt-3 inline-flex items-center gap-1 label-caps text-accent">
                  Explore <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* FEATURED PRODUCTS */}
      <Section eyebrow="Our Product Range" title="Featured products" link={{ to: "/products", label: "View all products" }}>
        {isLoading ? (
          <SkeletonGrid />
        ) : showcase.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {showcase.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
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