import React from "react";
import { Link } from "react-router-dom";
import { Phone, Mail } from "lucide-react";

// Sticky bottom bar for mobile — quick contact + enquiry
export default function MobileQuoteBar() {
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-2 border-t border-border bg-background/95 backdrop-blur-md">
      <a
        href="tel:+91 7877306409"
        className="flex items-center justify-center gap-2 py-3 text-sm font-semibold text-foreground border-r border-border"
      >
        <Phone className="h-4 w-4 text-accent" /> Contact
      </a>
      <Link
        to="/request-quote"
        className="flex items-center justify-center gap-2 py-3 text-sm font-semibold text-primary bg-accent"
      >
        <Mail className="h-4 w-4" /> Enquire
      </Link>
    </div>
  );
}