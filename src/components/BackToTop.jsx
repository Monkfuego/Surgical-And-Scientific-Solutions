import React from "react";
import { ArrowUp } from "lucide-react";

export default function BackToTop() {
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!visible) return null;
  return <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} className="fixed bottom-6 right-4 z-40 grid translate-x-0 place-items-center rounded-full border border-border bg-background/95 p-2 text-primary shadow-lg backdrop-blur hover:border-accent hover:text-accent md:left-1/2 md:right-auto md:-translate-x-1/2 md:p-3"><ArrowUp className="h-4 w-4" /></button>;
}
