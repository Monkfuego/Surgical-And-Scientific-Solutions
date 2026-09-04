import React from "react";
import { Link } from "react-router-dom";
import { FileText, Phone, Mail, MapPin } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";
import { settingsAPI } from "@/admin/api";

export default function Footer() {
  const [brochureUrl, setBrochureUrl] = React.useState("");

  React.useEffect(() => {
    settingsAPI.getPublic()
      .then((response) => setBrochureUrl(response?.data?.brochure_url || ""))
      .catch(() => setBrochureUrl(""));
  }, []);

  return (
    <footer className="bg-primary text-primary-foreground/70 mt-24">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-md bg-accent text-primary font-display font-bold text-lg">
                S
              </div>
              <div>
                <div className="font-display font-bold text-base text-primary-foreground">
                  Surgical And Scientific Solution
                </div>
                <div className="label-caps text-accent mt-0.5">SSS</div>
              </div>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-primary-foreground/55 max-w-sm">
              A supplier of medical, surgical, scientific and hospital supplies —
              serving hospitals, clinics, operating theatres, sterilization
              departments, physiotherapy centres and healthcare institutions.
            </p>
          </div>

          {/* Categories */}
          <div className="lg:col-span-4">
            <h4 className="label-caps text-accent mb-4">Product Categories</h4>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <Link
                    to={`/products?category=${c.slug}`}
                    className="text-primary-foreground/55 hover:text-accent transition-colors"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-4">
            <h4 className="label-caps text-accent mb-4">Get in Touch</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <Phone className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                <div><a href="tel:+917073488248" className="block hover:text-accent transition-colors">7073484828</a><a href="tel:+911414376908" className="mt-1 block hover:text-accent transition-colors">0141-4376908</a></div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                <a href="mailto:surgicalandscientificsolutions@gmail.com" className="hover:text-accent transition-colors">
                  surgicalandscientificsolutions@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="h-4 w-4 mt-0.5 text-accent shrink-0" />
                <span className="text-primary-foreground/55">
                  Basement of Plot No B-1/8, Gandhi Path, Chitrakoot, Vaishali Nagar, Jaipur – 302021
                </span>
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                to="/request-quote"
                className="inline-flex items-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
              >
                Request a Quote
              </Link>
              {brochureUrl && (
                <a href={brochureUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-primary-foreground/25 px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:border-accent hover:text-accent transition-colors">
                  <FileText size={16} /> Download brochure
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-2 border-t border-primary-foreground/10 pt-6 text-xs text-primary-foreground/45 sm:grid-cols-2">
          <span>GSTIN: 08AHYPB0684J1ZV</span>
          <span>D.L. No.: DRUG/2025-26/141185-141186</span>
        </div>

        <div className="mt-14 pt-6 border-t border-primary-foreground/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-primary-foreground/40">
          <span>© {new Date().getFullYear()} Surgical And Scientific Solution. All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link to="/about" className="hover:text-accent transition-colors">About</Link>
            <Link to="/solutions" className="hover:text-accent transition-colors">Solutions</Link>
            <Link to="/contact" className="hover:text-accent transition-colors">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}