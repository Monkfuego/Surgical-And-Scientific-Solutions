import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IndianRupee, MessageSquare, Package, ShoppingCart, Tags, TrendingUp, Users } from "lucide-react";
import { productsAPI, suppliersAPI, categoriesAPI, enquiriesAPI } from "./api";

export function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalSuppliers: 0,
    totalCategories: 0,
    newEnquiries: 0,
    inReviewEnquiries: 0,
    repliedEnquiries: 0,
    closedEnquiries: 0,
    activeCarts: 0,
    cartValue: 0,
    cartItems: 0,
  });
  const [activeCarts, setActiveCarts] = useState([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [products, suppliers, categories, submitted, inReview, replied, closed] = await Promise.all([
          productsAPI.getAll({ limit: 1 }),
          suppliersAPI.getAll(1, 1),
          categoriesAPI.getAll(),
          enquiriesAPI.getAll({ status: "submitted", limit: 1 }).catch(() => null),
          enquiriesAPI.getAll({ status: "in_review", limit: 1 }).catch(() => null),
          enquiriesAPI.getAll({ status: "replied", limit: 1 }).catch(() => null),
          enquiriesAPI.getAll({ status: "closed", limit: 1 }).catch(() => null),
        ]);
        setStats((current) => ({
          ...current,
          totalProducts: products?.data?.pagination?.total || 0,
          totalSuppliers: suppliers?.data?.pagination?.total || 0,
          totalCategories: Array.isArray(categories?.data) ? categories.data.length : 0,
          newEnquiries: submitted?.data?.pagination?.total || 0,
          inReviewEnquiries: inReview?.data?.pagination?.total || 0,
          repliedEnquiries: replied?.data?.pagination?.total || 0,
          closedEnquiries: closed?.data?.pagination?.total || 0,
        }));
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
      }
    };

    const readActiveCarts = () => {
      try {
        const items = JSON.parse(localStorage.getItem("sss_cart_v1") || "[]");
        const grouped = Object.values(items.reduce((groups, item) => {
          const email = item.userEmail || "guest@example.com";
          groups[email] ||= { userEmail: email, userName: item.userName || "Guest", items: [] };
          groups[email].items.push(item);
          return groups;
        }, {}));
        setActiveCarts(grouped);
        setStats((current) => ({
          ...current,
          activeCarts: grouped.length,
          cartItems: grouped.reduce((sum, cart) => sum + cart.items.reduce((count, item) => count + Number(item.quantity || 0), 0), 0),
          cartValue: grouped.reduce((sum, cart) => sum + cart.items.reduce((value, item) => value + Number(item.price || 0) * Number(item.quantity || 0), 0), 0),
        }));
      } catch {
        setActiveCarts([]);
      }
    };

    fetchStats();
    readActiveCarts();
    window.addEventListener("sss-cart-updated", readActiveCarts);
    return () => window.removeEventListener("sss-cart-updated", readActiveCarts);
  }, []);

  const ticketTotal = stats.newEnquiries + stats.inReviewEnquiries + stats.repliedEnquiries + stats.closedEnquiries;
  const newEnd = ticketTotal ? (stats.newEnquiries / ticketTotal) * 100 : 0;
  const reviewEnd = ticketTotal ? newEnd + (stats.inReviewEnquiries / ticketTotal) * 100 : 0;
  const repliedEnd = ticketTotal ? reviewEnd + (stats.repliedEnquiries / ticketTotal) * 100 : 0;

  const metrics = [
    { title: "Catalogue products", value: stats.totalProducts, icon: Package, tone: "primary" },
    { title: "New enquiries", value: stats.newEnquiries, icon: MessageSquare, tone: "gold" },
    { title: "Active customer carts", value: stats.activeCarts, icon: ShoppingCart, tone: "green" },
    { title: "Estimated cart value", value: `₹${stats.cartValue.toLocaleString("en-IN")}`, icon: IndianRupee, tone: "gold" },
  ];

  return (
    <div className="space-y-8">
      <header className="animate-fade-up">
        <p className="label-caps text-accent">Overview</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Welcome to Admin Panel</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">A focused view of catalogue health, customer demand, and enquiry activity.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ title, value, icon: Icon, tone }, index) => (
          <div key={title} className="animate-fade-up rounded-xl border border-border bg-card p-5 shadow-sm" style={{ animationDelay: `${index * 55}ms` }}>
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-medium text-muted-foreground">{title}</p><p className="mt-3 text-2xl font-bold text-primary">{value}</p></div>
              <div className={`grid h-10 w-10 place-items-center rounded-lg ${tone === "gold" ? "bg-accent/20 text-primary" : tone === "green" ? "bg-emerald-100 text-emerald-700" : "bg-primary/10 text-primary"}`}><Icon size={19} /></div>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-end justify-between gap-3">
          <div><p className="label-caps text-accent">Shortcuts</p><h2 className="mt-1 font-display text-xl font-bold text-primary">Manage your operation</h2></div>
          <span className="hidden text-xs text-muted-foreground sm:block">Frequently used areas</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickLink to="/admin/products" icon={Package} title="Products" text="Catalogue and inventory" />
          <QuickLink to="/admin/suppliers" icon={TrendingUp} title="Suppliers" text="Brands and procurement" />
          <QuickLink to="/admin/enquiries" icon={MessageSquare} title="Enquiries" text="Open and reply to tickets" />
          <QuickLink to="/admin/carts" icon={ShoppingCart} title="Active carts" text="Review customer selections" />
        </div>
      </section>

      <section>
        <div className="mb-4"><p className="label-caps text-accent">Insights</p><h2 className="mt-1 font-display text-xl font-bold text-primary">Demand and service signals</h2></div>
        <div className="grid gap-5 lg:grid-cols-2">
          <InsightCard title="Enquiry pipeline" subtitle="Where customer conversations currently stand">
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative grid h-36 w-36 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#3B131E 0 ${newEnd}%, #C9A227 ${newEnd}% ${reviewEnd}%, #10b981 ${reviewEnd}% ${repliedEnd}%, #e5e7eb ${repliedEnd}% 100%)` }}>
                <div className="grid h-24 w-24 place-items-center rounded-full bg-card text-center"><strong className="text-2xl text-primary">{ticketTotal}</strong><span className="text-[10px] text-muted-foreground">total tickets</span></div>
              </div>
              <div className="w-full max-w-xs space-y-3"><Legend color="bg-primary" label="New" value={stats.newEnquiries} /><Legend color="bg-accent" label="In review" value={stats.inReviewEnquiries} /><Legend color="bg-emerald-500" label="Replied" value={stats.repliedEnquiries} /><Legend color="bg-muted-foreground/40" label="Closed" value={stats.closedEnquiries} /></div>
            </div>
          </InsightCard>
          <InsightCard title="Customer demand" subtitle="Live cart activity, not accounting revenue">
            <div className="space-y-5"><Bar label="Active customers" value={stats.activeCarts} rawValue={stats.activeCarts} max={Math.max(stats.activeCarts, 10)} color="bg-primary" /><Bar label="Items selected" value={stats.cartItems} rawValue={stats.cartItems} max={Math.max(stats.cartItems, 10)} color="bg-accent" /><Bar label="Estimated selection value" value={`₹${stats.cartValue.toLocaleString("en-IN")}`} rawValue={stats.cartValue} max={Math.max(stats.cartValue, 10000)} color="bg-emerald-500" /></div>
          </InsightCard>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-3"><div><p className="label-caps text-accent">Live activity</p><h2 className="mt-1 font-display text-xl font-bold text-primary">Active carts</h2></div><Link to="/admin/carts" className="text-xs font-semibold text-accent hover:underline">View all</Link></div>
        {activeCarts.length === 0 ? <p className="mt-5 text-sm text-muted-foreground">No active carts right now.</p> : <div className="mt-5 grid gap-3 md:grid-cols-2">{activeCarts.slice(0, 4).map((cart) => <Link to="/admin/carts" key={cart.userEmail} className="rounded-lg border border-border bg-muted/30 p-4 transition hover:-translate-y-0.5 hover:border-accent hover:shadow-sm"><div className="flex items-center justify-between gap-2"><div><p className="font-semibold text-primary">{cart.userName}</p><p className="text-xs text-muted-foreground">{cart.userEmail}</p></div><span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">{cart.items.length} items</span></div><div className="mt-3 flex flex-wrap gap-2">{cart.items.slice(0, 3).map((item) => <span key={`${cart.userEmail}-${item.id}`} className="rounded-full border border-border bg-card px-2 py-1 text-xs text-foreground/70">{item.name}</span>)}</div></Link>)}</div>}
      </section>

      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground"><Capability icon={Package} text="Multi-image catalogue" /><Capability icon={Tags} text="Tiered pricing and MOQ" /><Capability icon={Users} text="Supplier management" /><Capability icon={MessageSquare} text="Persistent ticket conversations" /></div>
    </div>
  );
}

function QuickLink({ to, icon: Icon, title, text }) {
  return <Link to={to} className="group rounded-lg border border-border bg-background p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-sm"><Icon size={20} className="text-accent transition-transform duration-200 group-hover:scale-110" /><p className="mt-3 font-semibold text-primary">{title}</p><p className="mt-1 text-xs text-muted-foreground">{text}</p></Link>;
}

function InsightCard({ title, subtitle, children }) {
  return <div className="animate-fade-up rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"><h3 className="font-display text-lg font-bold text-primary">{title}</h3><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p><div className="mt-6">{children}</div></div>;
}

function Legend({ color, label, value }) {
  return <div className="flex items-center justify-between gap-5 text-sm"><span className="flex items-center gap-2 text-muted-foreground"><span className={`h-2.5 w-2.5 rounded-full ${color}`} />{label}</span><strong className="text-primary">{value}</strong></div>;
}

function Bar({ label, value, rawValue, max, color }) {
  return <div><div className="mb-2 flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><strong className="text-primary">{value}</strong></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${color} transition-all duration-1000`} style={{ width: `${Math.min(100, (Number(rawValue || 0) / max) * 100)}%` }} /></div></div>;
}

function Capability({ icon: Icon, text }) {
  return <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2"><Icon size={14} className="text-accent" />{text}</span>;
}
