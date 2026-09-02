import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Stethoscope, FlaskConical, Boxes, Recycle, Syringe, Shirt, Beaker, Activity } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";

const SOLUTIONS = [
  {
    slug: "patient-care",
    icon: Stethoscope,
    title: "Patient Assessment & Care",
    text: "Diagnostic and monitoring instruments — blood pressure, glucose, oxygen saturation, thermometry, suction and respiratory support for wards, OPD and ICU.",
  },
  {
    slug: "surgical-instruments",
    icon: Syringe,
    title: "Surgical Instruments",
    text: "Precision stainless steel instruments for operating theatres — needle holders, scissors, forceps and speculums, supplied for OT and procedural use.",
  },
  {
    slug: "sterilization",
    icon: FlaskConical,
    title: "Sterilization & CSSD",
    text: "A specialised range for sterile processing departments — autoclave and EO indicators, biological indicators, packaging, labels, chemicals and accessories.",
  },
  {
    slug: "physiotherapy",
    icon: Activity,
    title: "Physiotherapy & Rehabilitation",
    text: "Electrotherapy, traction and rehabilitation equipment — IFT, TENS, ultrasound, CPM, exercise and mobility aids for physiotherapy centres.",
  },
  {
    slug: "biomedical-waste-bags",
    icon: Recycle,
    title: "Biomedical Waste Management",
    text: "Colour-coded biomedical waste bags in multiple sizes for segregation and safe disposal as per bio-medical waste management norms.",
  },
  {
    slug: "tapes-bandages-gauzes",
    icon: Boxes,
    title: "Medical Consumables",
    text: "Tapes, bandages, gauze swabs, dressings and cotton — the everyday consumables that keep wards and dressing rooms running.",
  },
  {
    slug: "chemicals",
    icon: Beaker,
    title: "Laboratory Chemicals",
    text: "Laboratory and medical-use chemicals for hospitals, diagnostic centres and laboratories.",
  },
  {
    slug: "hospital-garments",
    icon: Shirt,
    title: "Hospital Garments",
    text: "Medical apparel and patient-care garments for hospitals and clinical staff.",
  },
  {
    slug: "hospital-essentials",
    icon: Boxes,
    title: "Hospital Essentials",
    text: "Day-to-day essentials for wards, OT, examination and patient care across hospitals and clinics.",
  },
];

export default function Solutions() {
  return (
    <div>
      <div className="border-b border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Solutions" }]} />
          <div className="flex items-center gap-2 label-caps text-accent mt-4">
            <span className="h-px w-8 bg-accent" /> Solutions
          </div>
          <h1 className="mt-4 font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-primary tracking-tight max-w-3xl text-balance">
            Healthcare supply solutions, organised by need.
          </h1>
          <p className="mt-4 text-muted-foreground max-w-2xl leading-relaxed">
            From patient assessment to sterilization and ward essentials — explore how
            our catalogue maps to the departments and functions across a healthcare
            institution.
          </p>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SOLUTIONS.map((s, i) => (
            <div
              key={s.slug}
              className="group flex flex-col rounded-lg border border-border bg-card p-6 hover:border-accent/60 hover:shadow-md transition-all duration-300 animate-fade-up"
              style={{ animationDelay: `${i * 0.04}s` }}
            >
              <div className="grid h-11 w-11 place-items-center rounded-md bg-accent/10 text-accent">
                <s.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display font-semibold text-lg text-primary">{s.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed flex-1">{s.text}</p>
              <Link
                to={`/products?category=${s.slug}`}
                className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline"
              >
                Browse {s.title} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Process */}
      <section className="border-t border-border bg-secondary/30">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex items-center gap-2 label-caps text-accent">
            <span className="h-px w-8 bg-accent" /> How it works
          </div>
          <h2 className="mt-3 font-display font-bold text-2xl sm:text-3xl text-primary">A simple procurement process</h2>
          <div className="mt-8 grid md:grid-cols-4 gap-5">
            {[
              { n: "01", t: "Browse the catalogue", d: "Find products by category, subcategory or search." },
              { n: "02", t: "Request a quote", d: "Share your product, sizes, quantity and timeline." },
              { n: "03", t: "Receive a proposal", d: "Our team prepares a tailored quotation for your institution." },
              { n: "04", t: "Confirmed supply", d: "We fulfil your order with reliable availability and service." },
            ].map((x) => (
              <div key={x.n} className="rounded-lg border border-border bg-card p-5">
                <div className="font-display font-bold text-xl text-accent">{x.n}</div>
                <h3 className="mt-2 font-display font-semibold text-sm text-primary">{x.t}</h3>
                <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{x.d}</p>
              </div>
            ))}
          </div>
          <Link
            to="/request-quote"
            className="mt-10 inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
          >
            Start a quote request <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}