import React from "react";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import EnquiryForm from "@/components/EnquiryForm";

export default function Contact() {
  return (
    <div>
      <div className="border-b border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contact" }]} />
          <div className="flex items-center gap-2 label-caps text-accent mt-4">
            <span className="h-px w-8 bg-accent" /> Contact
          </div>
          <h1 className="mt-4 font-display font-bold text-3xl sm:text-4xl text-primary tracking-tight">
            Get in touch
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl">
            Questions about a product, a custom requirement, or a bulk supply enquiry —
            reach out and our team will respond.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-14 grid lg:grid-cols-12 gap-10">
        {/* Contact details */}
        <div className="lg:col-span-5">
          <h2 className="font-display font-semibold text-lg text-primary">Contact details</h2>
          <div className="mt-5 space-y-4">
            <ContactRow icon={Phone} label="Mobile" value="7073484828" href="tel:+917073488248" />
            <ContactRow icon={Phone} label="Phone" value="0141-4376908" href="tel:+911414376908" />
            <ContactRow icon={Mail} label="Email" value="surgicalandscientificsolutions@gmail.com" href="mailto:surgicalandscientificsolutions@gmail.com" />
            <ContactRow icon={MapPin} label="Address" value="Basement of Plot No B-1/8, Gandhi Path, Chitrakoot, Vaishali Nagar, Jaipur – 302021" />
            <ContactRow icon={Clock} label="Hours" value="Mon–Sat, 9:00 AM – 6:00 PM IST" />
          </div>

          <div className="mt-4 rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
            <p><strong className="text-primary">GSTIN:</strong> 08AHYPB0684J1ZV</p>
            <p className="mt-2"><strong className="text-primary">D.L. No.:</strong> DRUG/2025-26/141185-141186</p>
          </div>

          <div className="mt-8 rounded-lg border border-border bg-secondary/40 p-5">
            <h3 className="font-display font-semibold text-sm text-primary">For institutions & distributors</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              We support hospitals, clinics, diagnostic centres, nursing homes,
              laboratories and distributors with quote-driven supply. Share your
              requirements and we'll prepare a tailored proposal.
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <h2 className="font-display font-semibold text-lg text-primary">Send us a message</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Fill in the form below and we'll get back to you.
            </p>
            <div className="mt-6">
              <EnquiryForm source="contact" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactRow({ icon: Icon, label, value, href }) {
  const content = (
    <div className="flex items-start gap-4 rounded-lg border border-border bg-card p-4 hover:border-accent/40 transition-colors">
      <div className="grid h-10 w-10 place-items-center rounded-md bg-accent/10 text-accent shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <div className="label-caps text-muted-foreground">{label}</div>
        <div className="mt-0.5 text-sm font-medium text-primary">{value}</div>
      </div>
    </div>
  );
  return href ? <a href={href} className="block">{content}</a> : content;
}