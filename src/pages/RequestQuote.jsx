import React from "react";
import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import EnquiryForm from "@/components/EnquiryForm";
import { useCart } from "@/lib/cartContext";

export default function RequestQuote() {
  const { buyItems, quoteItems } = useCart();
  const cartItems = [...buyItems, ...quoteItems];
  return (
    <div>
      <div className="border-b border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Request a Quote" }]} />
          <div className="flex items-center gap-2 label-caps text-accent mt-4">
            <span className="h-px w-8 bg-accent" /> B2B Enquiry
          </div>
          <h1 className="mt-4 font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-primary tracking-tight text-balance">
            Request a Quote
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl leading-relaxed">
            Tell us what you need — products, specifications, sizes and quantities —
            and our team will prepare a tailored proposal for your institution.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-14 grid lg:grid-cols-12 gap-10">
        {/* Info side */}
        <div className="lg:col-span-4">
          <div className="space-y-5">
            <InfoCard icon={FileText} title="Detailed quotations" text="Share product names, sizes, variants and quantities for an accurate proposal." />
            <InfoCard icon={FileText} title="Bulk & institutional" text="We support hospital, clinic and distributor procurement at scale." />
            <InfoCard icon={FileText} title="Fast response" text="Our team responds to enquiries during business hours." />
          </div>
          <div className="mt-8 rounded-lg border border-border bg-secondary/40 p-5">
            <p className="text-sm text-muted-foreground">
              Prefer to browse first?{" "}
              <Link to="/products" className="font-semibold text-accent hover:underline">
                Explore the catalogue
              </Link>
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-8">
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <EnquiryForm source="request-quote" cartItems={cartItems} />
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, title, text }) {
  return (
    <div className="flex items-start gap-4">
      <div className="grid h-10 w-10 place-items-center rounded-md bg-accent/10 text-accent shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <h3 className="font-display font-semibold text-sm text-primary">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{text}</p>
      </div>
    </div>
  );
}