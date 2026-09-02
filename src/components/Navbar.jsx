import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Menu, X, Search, ChevronDown, Phone } from "lucide-react";
import { CATEGORIES } from "@/lib/categories";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const _megaRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const submitSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  const navLinks = [
    { to: "/", label: "Home" },
    { to: "/products", label: "Products" },
    { to: "/about", label: "About Us" },
    { to: "/solutions", label: "Solutions" },
    { to: "/contact", label: "Contact" },
  ];

  return (
    <>
      {/* Top utility strip */}
      <div className="hidden md:block bg-primary text-primary-foreground/80 text-xs">
        <div className="mx-auto max-w-7xl px-6 flex items-center justify-between h-9">
          <span className="label-caps tracking-widest text-accent">
            Surgical And Scientific Solution
          </span>
          <div className="flex items-center gap-6">
            <span className="label-caps">Medical • Surgical • Scientific • Hospital Supplies</span>
            <a href="tel:+91 7877306409" className="flex items-center gap-1.5 hover:text-accent transition-colors">
              <Phone className="h-3 w-3" /> +91 7877306409
            </a>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b transition-shadow ${
          scrolled ? "shadow-sm border-border" : "border-border/60"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 shrink-0">
              <div className="grid h-10 w-10 place-items-center rounded-md bg-primary text-accent font-display font-bold text-lg ring-1 ring-accent/40">
                S
              </div>
              <div className="leading-none">
                <div className="font-display font-bold text-primary text-base tracking-tight">
                  SSS
                </div>
                <div className="label-caps text-muted-foreground mt-0.5 hidden sm:block">
                  Scientific & Surgical
                </div>
              </div>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.slice(0, 2).map((l) => (
                <NavLink key={l.to} to={l.to} label={l.label} active={location.pathname === l.to} />
              ))}

              {/* Categories mega-menu trigger */}
              <div
                className="relative"
                onMouseEnter={() => setMegaOpen(true)}
                onMouseLeave={() => setMegaOpen(false)}
              >
                <button className="flex items-center gap-1 px-3.5 py-2 text-sm font-medium text-foreground/80 hover:text-foreground transition-colors">
                  Categories
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${megaOpen ? "rotate-180" : ""}`} />
                </button>
                {megaOpen && <MegaMenu />}
              </div>

              {navLinks.slice(2).map((l) => (
                <NavLink key={l.to} to={l.to} label={l.label} active={location.pathname === l.to} />
              ))}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSearchOpen((s) => !s)}
                className="grid h-9 w-9 place-items-center rounded-md text-foreground/70 hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>
              <Link
                to="/request-quote"
                className="hidden sm:inline-flex items-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
              >
                Request a Quote
              </Link>
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden grid h-9 w-9 place-items-center rounded-md text-foreground hover:bg-muted"
                aria-label="Menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Search bar */}
          {searchOpen && (
            <div className="pb-3 border-t border-border/60 -mx-4 sm:-mx-6 px-4 sm:px-6">
              <form onSubmit={submitSearch} className="flex items-center gap-2 pt-3">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products — e.g. forceps, BP machine, autoclave…"
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
                />
                <button type="submit" className="text-sm font-semibold text-accent hover:underline">
                  Search
                </button>
              </form>
            </div>
          )}
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-[85%] max-w-sm bg-background shadow-2xl flex flex-col">
            <div className="flex items-center justify-between h-16 px-4 border-b border-border">
              <span className="font-display font-bold text-primary">Menu</span>
              <button onClick={() => setMobileOpen(false)} className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <form onSubmit={submitSearch} className="px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2 rounded-md border border-input px-3 py-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products…"
                    className="flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
              </form>
              <nav className="px-2 py-2">
                {navLinks.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    className="block px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted rounded-md"
                  >
                    {l.label}
                  </Link>
                ))}
                <div className="px-3 pt-4 pb-1 label-caps text-muted-foreground">Categories</div>
                {CATEGORIES.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/products?category=${c.slug}`}
                    className="block px-3 py-2 text-sm text-foreground/70 hover:bg-muted rounded-md"
                  >
                    {c.name}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="p-4 border-t border-border">
              <Link
                to="/request-quote"
                className="block text-center rounded-md bg-accent px-4 py-3 text-sm font-semibold text-primary"
              >
                Request a Quote
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function NavLink({ to, label, active }) {
  return (
    <Link
      to={to}
      className={`relative px-3.5 py-2 text-sm font-medium transition-colors ${
        active ? "text-foreground" : "text-foreground/70 hover:text-foreground"
      }`}
    >
      {label}
      {active && <span className="absolute bottom-0 left-3.5 right-3.5 h-0.5 bg-accent" />}
    </Link>
  );
}

function MegaMenu() {
  const cols = [
    CATEGORIES.slice(0, 3),
    CATEGORIES.slice(3, 6),
    CATEGORIES.slice(6, 9),
  ];
  return (
    <div className="absolute left-1/2 top-full -translate-x-1/2 pt-2 w-[min(92vw,64rem)]">
      <div className="rounded-lg border border-border bg-popover shadow-2xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-x divide-border">
          {cols.map((col, ci) => (
            <div key={ci} className="p-5">
              {col.map((cat) => (
                <div key={cat.slug} className="mb-5 last:mb-0">
                  <Link
                    to={`/products?category=${cat.slug}`}
                    className="group flex items-center justify-between"
                  >
                    <span className="font-display font-semibold text-sm text-primary group-hover:text-accent transition-colors">
                      {cat.name}
                    </span>
                    <span className="label-caps text-muted-foreground group-hover:text-accent transition-colors">
                      View →
                    </span>
                  </Link>
                  <div className="mt-1.5 h-px bg-border" />
                  <ul className="mt-2 space-y-1">
                    {cat.subcategories.slice(0, 6).map((sub) => (
                      <li key={sub}>
                        <Link
                          to={`/products?category=${cat.slug}&sub=${encodeURIComponent(sub)}`}
                          className="text-[13px] text-foreground/65 hover:text-accent transition-colors block py-0.5"
                        >
                          {sub}
                        </Link>
                      </li>
                    ))}
                    {cat.subcategories.length > 6 && (
                      <li className="label-caps text-muted-foreground pt-1">
                        +{cat.subcategories.length - 6} more
                      </li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </div>
        <Link
          to="/products"
          className="flex items-center justify-between px-5 py-3 bg-muted/50 border-t border-border text-sm font-semibold text-primary hover:bg-muted transition-colors"
        >
          Browse the full master catalogue
          <span className="text-accent">→</span>
        </Link>
      </div>
    </div>
  );
}