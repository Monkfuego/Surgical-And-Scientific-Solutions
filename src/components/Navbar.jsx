import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Menu, X, Search, ChevronDown, Phone, ShoppingCart, LogIn, UserPlus, LogOut, ShieldCheck } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { useAuth } from "@/lib/AuthContext";
import { useCart } from "@/lib/cartContext";
import { useProducts } from "@/hooks/useProducts";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef(null);
  const megaCloseTimer = useRef(null);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { buyCount } = useCart();
  const { data: products = [] } = useProducts();
  const categories = useCategories();
  const navigate = useNavigate();
  const location = useLocation();
  const suggestions = searchQuery.trim().length < 1 ? [] : products
    .map((product) => ({ product, score: searchScore(product, searchQuery) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ product }) => product);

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
    if (!searchOpen) return undefined;
    const onPointer = (event) => { if (!searchRef.current?.contains(event.target)) setSearchOpen(false); };
    const onKey = (event) => { if (event.key === "Escape") setSearchOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [searchOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => () => window.clearTimeout(megaCloseTimer.current), []);

  const openMegaMenu = () => {
    window.clearTimeout(megaCloseTimer.current);
    setMegaOpen(true);
  };

  const closeMegaMenu = () => {
    window.clearTimeout(megaCloseTimer.current);
    megaCloseTimer.current = window.setTimeout(() => setMegaOpen(false), 120);
  };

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
      <div className="hidden md:block bg-primary text-primary-foreground/80 text-xs">
        <div className="mx-auto max-w-7xl px-6 flex items-center justify-between h-9">
          <span className="label-caps tracking-widest text-accent">Surgical And Scientific Solution</span>
          <div className="flex items-center gap-6">
            <span className="label-caps">Medical • Surgical • Scientific • Hospital Supplies</span>
            <a href="tel:+91 7877306409" className="flex items-center gap-1.5 hover:text-accent transition-colors">
              <Phone className="h-3 w-3" /> +91 7877306409
            </a>
          </div>
        </div>
      </div>

      <header ref={searchRef} className={`sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b transition-shadow ${scrolled ? "shadow-sm border-border" : "border-border/60"}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-3 shrink-0">
              <div className="grid h-10 w-10 place-items-center rounded-md bg-primary text-accent font-display font-bold text-lg ring-1 ring-accent/40">
                S
              </div>
              <div className="leading-none">
                <div className="font-display font-bold text-primary text-base tracking-tight">SSS</div>
                <div className="label-caps text-muted-foreground mt-0.5 hidden sm:block">Scientific & Surgical</div>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.slice(0, 2).map((l) => (
                <NavLink key={l.to} to={l.to} label={l.label} active={location.pathname === l.to} />
              ))}

              <div className="relative" onMouseEnter={openMegaMenu} onMouseLeave={closeMegaMenu}>
                <button className="flex items-center gap-1 px-3.5 py-2 text-sm font-medium text-foreground/80 hover:text-foreground transition-colors">
                  Categories
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${megaOpen ? "rotate-180" : ""}`} />
                </button>
                {megaOpen && <MegaMenu categories={categories} scrolled={scrolled} onMouseEnter={openMegaMenu} onMouseLeave={closeMegaMenu} />}
              </div>

              {navLinks.slice(2).map((l) => (
                <NavLink key={l.to} to={l.to} label={l.label} active={location.pathname === l.to} />
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <button onClick={() => setSearchOpen((s) => !s)} className="grid h-9 w-9 place-items-center rounded-md text-foreground/70 hover:text-foreground hover:bg-muted transition-colors" aria-label="Search">
                <Search className="h-4 w-4" />
              </button>

              <Link to="/request-quote" className="hidden sm:inline-flex items-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors">
                Request a Quote
              </Link>

              <Link to="/cart" className="relative grid h-9 w-9 place-items-center rounded-md text-foreground/70 hover:text-foreground hover:bg-muted transition-colors" aria-label="Cart">
                <ShoppingCart className="h-4 w-4" />
                {buyCount > 0 && <span className="absolute -right-1 -top-1 min-w-4 h-4 rounded-full bg-accent text-[10px] font-bold text-primary flex items-center justify-center">{buyCount}</span>}
              </Link>

              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <Link to="/admin" className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold text-primary hover:border-accent hover:text-accent">
                      <ShieldCheck className="h-3.5 w-3.5" /> Admin
                    </Link>
                  )}
                  <button onClick={logout} className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold text-primary hover:border-accent hover:text-accent">
                    <LogOut className="h-3.5 w-3.5" /> Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold text-primary hover:border-accent hover:text-accent">
                    <LogIn className="h-3.5 w-3.5" /> Sign in
                  </Link>
                  <Link to="/register" className="hidden sm:inline-flex items-center gap-1 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                    <UserPlus className="h-3.5 w-3.5" /> Sign up
                  </Link>
                </>
              )}

              <button onClick={() => setMobileOpen(true)} className="lg:hidden grid h-9 w-9 place-items-center rounded-md text-foreground hover:bg-muted" aria-label="Menu">
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="relative pb-3 border-t border-border/60 -mx-4 sm:-mx-6 px-4 sm:px-6">
              <form onSubmit={submitSearch} className="flex items-center gap-2 pt-3">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search products — e.g. forceps, BP machine, autoclave…" className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70" />
                <button type="submit" className="text-sm font-semibold text-accent hover:underline">Search</button>
              </form>
              {suggestions.length > 0 && (
                <div className="absolute left-4 right-4 top-full z-20 mt-1 overflow-hidden rounded-lg border border-border bg-popover shadow-xl sm:left-6 sm:right-6">
                  {suggestions.map((product) => (
                    <Link key={product.id} to={`/products/${product.slug}`} className="flex items-center gap-3 border-b border-border p-3 last:border-0 hover:bg-muted" onClick={() => setSearchOpen(false)}>
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-muted">
                        {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0"><p className="truncate text-sm font-semibold text-primary">{product.name}</p><p className="line-clamp-1 text-xs text-muted-foreground">{product.short_description}</p></div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-[85%] max-w-sm bg-background shadow-2xl flex flex-col">
            <div className="flex items-center justify-between h-16 px-4 border-b border-border">
              <span className="font-display font-bold text-primary">Menu</span>
              <button onClick={() => setMobileOpen(false)} className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="px-4 py-3 border-b border-border flex gap-2">
                {isAuthenticated ? (
                  <>
                    {isAdmin && <Link to="/admin" className="flex-1 rounded-md bg-primary px-3 py-2 text-center text-xs font-semibold text-primary-foreground">Admin</Link>}
                    <button onClick={logout} className="flex-1 rounded-md border border-border px-3 py-2 text-center text-xs font-semibold text-primary">Logout</button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="flex-1 rounded-md border border-border px-3 py-2 text-center text-xs font-semibold text-primary">Sign in</Link>
                    <Link to="/register" className="flex-1 rounded-md bg-primary px-3 py-2 text-center text-xs font-semibold text-primary-foreground">Sign up</Link>
                  </>
                )}
              </div>
              <nav className="px-2 py-2">
                {navLinks.map((l) => (
                  <Link key={l.to} to={l.to} className="block px-3 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted rounded-md">{l.label}</Link>
                ))}
                <div className="px-3 pt-4 pb-1 label-caps text-muted-foreground">Categories</div>
                {categories.map((c) => (
                  <Link key={c.slug} to={`/products?category=${c.slug}`} className="block px-3 py-2 text-sm text-foreground/70 hover:bg-muted rounded-md">{c.name}</Link>
                ))}
              </nav>
            </div>
            <div className="p-4 border-t border-border">
              <Link to="/request-quote" className="block text-center rounded-md bg-accent px-4 py-3 text-sm font-semibold text-primary">Request a Quote</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function searchScore(product, query) {
  const needle = query.toLowerCase().trim();
  const haystack = [product.name, product.subcategory, product.short_description, product.category].filter(Boolean).join(" ").toLowerCase();
  if (haystack.includes(needle)) return 100 - haystack.indexOf(needle);
  const words = needle.split(/\s+/);
  const matched = words.filter((word) => haystack.includes(word)).length;
  if (matched) return matched * 10;
  const name = String(product.name || "").toLowerCase();
  let distance = Math.abs(name.length - needle.length);
  for (let i = 0; i < Math.min(name.length, needle.length); i += 1) {
    if (name[i] !== needle[i]) distance += 1;
  }
  return distance <= 3 ? 5 - distance : 0;
}

function NavLink({ to, label, active }) {
  return (
    <Link to={to} className={`relative px-3.5 py-2 text-sm font-medium transition-colors ${active ? "text-foreground" : "text-foreground/70 hover:text-foreground"}`}>
      {label}
      {active && <span className="absolute bottom-0 left-3.5 right-3.5 h-0.5 bg-accent" />}
    </Link>
  );
}

function MegaMenu({ categories, scrolled, onMouseEnter, onMouseLeave }) {
  const columnCount = Math.min(4, Math.max(1, Math.ceil(categories.length / 4)));
  const itemsPerColumn = Math.ceil(categories.length / columnCount);
  const cols = Array.from({ length: columnCount }, (_, index) => categories.slice(index * itemsPerColumn, (index + 1) * itemsPerColumn));
  return (
    <div onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} className={`fixed left-1/2 z-[55] w-[min(96vw,80rem)] -translate-x-1/2 overflow-y-auto pt-2 ${scrolled ? "top-16" : "top-[6.25rem]"} max-h-[calc(100vh-5rem)]`}>
      <div className="overflow-hidden rounded-lg border border-border bg-popover shadow-2xl">
        <div className="grid grid-cols-1 divide-x divide-border sm:grid-cols-2 lg:grid-cols-4">
          {cols.map((col, ci) => (
            <div key={ci} className="p-5">
              {col.map((cat) => (
                <div key={cat.slug} className="mb-5 last:mb-0">
                  <Link to={`/products?category=${cat.slug}`} className="group flex items-center justify-between">
                    <span className="font-display font-semibold text-sm text-primary group-hover:text-accent transition-colors">{cat.name}</span>
                    <span className="label-caps text-muted-foreground group-hover:text-accent transition-colors">View →</span>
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