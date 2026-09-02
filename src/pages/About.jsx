import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Microscope, HeartPulse, Beaker, Factory, GraduationCap } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { categoryImage } from "@/lib/categoryImages";
import { Image } from "@/components/ui/image";
import Breadcrumbs from "@/components/Breadcrumbs";

const INSTITUTIONS = [
  { icon: Building2, label: "Hospitals" },
  { icon: HeartPulse, label: "Clinics" },
  { icon: Microscope, label: "Diagnostic Centres" },
  { icon: Building2, label: "Nursing Homes" },
  { icon: GraduationCap, label: "Medical Institutions" },
  { icon: Beaker, label: "Laboratories" },
  { icon: HeartPulse, label: "Physiotherapy Centres" },
  { icon: Factory, label: "Healthcare Facilities" },
];

export default function About() {
  return (
    <div>
      <div className="border-b border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "About Us" }]} />
          <div className="flex items-center gap-2 label-caps text-accent mt-4">
            <span className="h-px w-8 bg-accent" /> About SSS
          </div>
          <h1 className="mt-4 font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-primary tracking-tight max-w-3xl text-balance">
            Surgical And Scientific Solution
          </h1>
          <p className="mt-3 label-caps text-muted-foreground">
            Medical • Surgical • Scientific • Hospital Supplies
          </p>
        </div>
      </div>

      {/* Who we are */}
      <section className="mx-auto max-w-7xl px-6 py-16 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7">
          <SectionLabel>About</SectionLabel>
          <h2 className="mt-3 font-display font-bold text-2xl sm:text-3xl text-primary">Who We Are</h2>
          <p className="mt-5 text-foreground/80 leading-relaxed">
            Surgical And Scientific Solution (SSS) is a supplier of medical, surgical,
            scientific and hospital supplies. We work with hospitals, clinics,
            operating theatres, sterilization departments, physiotherapy centres and
            healthcare institutions — providing the products and professional service
            that procurement teams rely on.
          </p>
          <p className="mt-4 text-muted-foreground leading-relaxed">
            Our catalogue spans patient assessment and care, surgical instruments,
            tapes and dressings, physiotherapy, sterilization, biomedical waste
            management, chemicals, hospital garments and day-to-day hospital
            essentials — structured so it can grow with the needs of the institutions
            we serve.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-border">
            <Image src={categoryImage("surgical-instruments")} alt="Surgical instruments" className="h-full w-full" fittingType="fill" />
          </div>
        </div>
      </section>

      {/* What we supply */}
      <section className="border-t border-border bg-secondary/30">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <SectionLabel>Range</SectionLabel>
          <h2 className="mt-3 font-display font-bold text-2xl sm:text-3xl text-primary">What We Supply</h2>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                to={`/products?category=${c.slug}`}
                className="group flex items-start gap-4 rounded-lg border border-border bg-card p-5 hover:border-accent/60 transition-all"
              >
                <div className="h-14 w-14 rounded-md overflow-hidden border border-border shrink-0">
                  <Image src={categoryImage(c.slug)} alt={c.name} className="h-full w-full" fittingType="fill" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-sm text-primary group-hover:text-accent transition-colors">
                    {c.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{c.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Our approach */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <SectionLabel>Method</SectionLabel>
        <h2 className="mt-3 font-display font-bold text-2xl sm:text-3xl text-primary">Our Approach</h2>
        <div className="mt-8 grid md:grid-cols-3 gap-6">
          {[
            { n: "01", t: "Structured catalogue", d: "A clean category → subcategory → product hierarchy that makes finding the right supply fast and unambiguous." },
            { n: "02", t: "Quote-driven supply", d: "We work on enquiry and quotation — suited to institutional procurement, bulk requirements and custom specifications." },
            { n: "03", t: "Reliable availability", d: "Clear availability indicators and pack/unit information so procurement teams can plan with confidence." },
          ].map((x) => (
            <div key={x.n} className="rounded-lg border border-border bg-card p-6">
              <div className="font-display font-bold text-2xl text-accent">{x.n}</div>
              <h3 className="mt-3 font-display font-semibold text-primary">{x.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Institutions */}
      <section className="border-t border-border bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <SectionLabel light>Reach</SectionLabel>
          <h2 className="mt-3 font-display font-bold text-2xl sm:text-3xl">Industries & Institutions We Serve</h2>
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {INSTITUTIONS.map((it) => (
              <div key={it.label} className="flex items-center gap-3 rounded-lg border border-primary-foreground/15 bg-primary-foreground/5 px-4 py-4">
                <it.icon className="h-5 w-5 text-accent shrink-0" />
                <span className="text-sm font-medium">{it.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="rounded-2xl border border-border bg-secondary/50 px-8 py-12 text-center">
          <h2 className="font-display font-bold text-2xl text-primary text-balance">
            Let's discuss your supply requirements.
          </h2>
          <Link
            to="/request-quote"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
          >
            Request a Quote <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function SectionLabel({ children, light }) {
  return (
    <div className={`flex items-center gap-2 label-caps ${light ? "text-accent" : "text-accent"}`}>
      <span className="h-px w-8 bg-accent" /> {children}
    </div>
  );
}