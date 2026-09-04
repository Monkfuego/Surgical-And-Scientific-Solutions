import React, { useState, useEffect } from 'react';
import { productsAPI, suppliersAPI, categoriesAPI, enquiriesAPI } from './api';
import { Package, Users, MessageSquare, TrendingUp, ShoppingCart, IndianRupee } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Dashboard() {
  const [stats, setStats] = useState({ totalProducts: 0, totalSuppliers: 0, totalCategories: 0, newEnquiries: 0, inReviewEnquiries: 0, repliedEnquiries: 0, closedEnquiries: 0, activeCarts: 0, cartValue: 0, cartItems: 0 });
  const [activeCarts, setActiveCarts] = useState([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [products, suppliers, categories, enquiries, inReview, replied, closed] = await Promise.all([
          productsAPI.getAll({ limit: 1 }),
          suppliersAPI.getAll(1, 1),
          categoriesAPI.getAll(),
          enquiriesAPI.getAll({ status: 'submitted', limit: 1 }).catch(() => null),
          enquiriesAPI.getAll({ status: 'in_review', limit: 1 }).catch(() => null),
          enquiriesAPI.getAll({ status: 'replied', limit: 1 }).catch(() => null),
          enquiriesAPI.getAll({ status: 'closed', limit: 1 }).catch(() => null),
        ]);

        setStats((current) => ({
          ...current,
          totalProducts:           products?.data?.pagination?.total || 0,
          totalSuppliers:           suppliers?.data?.pagination?.total || 0,
          totalCategories:           Array.isArray(categories?.data) ? categories.data.length : 0,
          newEnquiries:           enquiries?.data?.pagination?.total || 0,
          inReviewEnquiries:      inReview?.data?.pagination?.total || 0,
          repliedEnquiries:       replied?.data?.pagination?.total || 0,
          closedEnquiries:        closed?.data?.pagination?.total || 0,
        }));
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      }
    };

    const readActiveCarts = () => {
      try {
        const raw = localStorage.getItem('sss_cart_v1');
        const items = raw ? JSON.parse(raw) : [];
        const grouped = Object.values(items.reduce((acc, item) => {
          const userKey = item.userEmail || 'guest@example.com';
          acc[userKey] = acc[userKey] || { userEmail: userKey, userName: item.userName || 'Guest', items: [] };
          acc[userKey].items.push(item);
          return acc;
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
    window.addEventListener('sss-cart-updated', readActiveCarts);
    return () => window.removeEventListener('sss-cart-updated', readActiveCarts);
  }, []);

  const statCards = [
    { title: 'Total Products', value: stats.totalProducts, icon: Package, color: 'blue' },
    { title: 'Total Suppliers', value: stats.totalSuppliers, icon: TrendingUp, color: 'green' },
    { title: 'Total Categories', value: stats.totalCategories, icon: Users, color: 'purple' },
    { title: 'New Enquiries', value: stats.newEnquiries, icon: MessageSquare, color: 'gold' },
    { title: 'Active Carts', value: stats.activeCarts, icon: ShoppingCart, color: 'green' },
    { title: 'Cart Value', value: `₹${stats.cartValue.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'gold' },
    { title: 'Items In Carts', value: stats.cartItems, icon: TrendingUp, color: 'purple' },
  ];
  const ticketTotal = stats.newEnquiries + stats.inReviewEnquiries + stats.repliedEnquiries + stats.closedEnquiries;
  const newEnd = ticketTotal ? (stats.newEnquiries / ticketTotal) * 100 : 0;
  const reviewEnd = ticketTotal ? newEnd + (stats.inReviewEnquiries / ticketTotal) * 100 : 0;
  const repliedEnd = ticketTotal ? reviewEnd + (stats.repliedEnquiries / ticketTotal) * 100 : 0;

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold text-primary sm:text-3xl">Welcome to Admin Panel</h1><p className="mt-1 text-sm text-muted-foreground">Monitor your catalogue and customer activity.</p></div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          const colorClasses = { blue: 'bg-primary/10 text-primary', green: 'bg-accent/20 text-primary', purple: 'bg-secondary text-primary', gold: 'bg-accent/30 text-primary' };

          return (
            <div key={idx} className="animate-fade-up rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6" style={{ animationDelay: `${idx * 45}ms` }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                  <p className="mt-2 text-3xl font-bold text-primary">{card.value}</p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <InsightCard title="Enquiry pipeline" subtitle="Current ticket distribution">
                    <div className="flex items-center gap-6">
                      <div className="relative grid h-32 w-32 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#3B131E 0 ${newEnd}%, #C9A227 ${newEnd}% ${reviewEnd}%, #10b981 ${reviewEnd}% ${repliedEnd}%, #e5e7eb ${repliedEnd}% 100%)` }}>
                        <div className="grid h-20 w-20 place-items-center rounded-full bg-card text-center"><strong className="text-xl text-primary">{ticketTotal}</strong><span className="text-[10px] text-muted-foreground">tickets</span></div>
                      </div>
                      <div className="space-y-2 text-sm"><Legend color="bg-primary" label="New" value={stats.newEnquiries} /><Legend color="bg-accent" label="In review" value={stats.inReviewEnquiries} /><Legend color="bg-emerald-500" label="Replied" value={stats.repliedEnquiries} /><Legend color="bg-muted-foreground/40" label="Closed" value={stats.closedEnquiries} /></div>
                    </div>
                  </InsightCard>
                  <InsightCard title="Cart activity" subtitle="Live customer selection signals">
                    <div className="space-y-4"><Bar label="Active customers" value={stats.activeCarts} max={Math.max(stats.activeCarts, 10)} color="bg-primary" /><Bar label="Items selected" value={stats.cartItems} max={Math.max(stats.cartItems, 10)} color="bg-accent" /><Bar label="Estimated value" value={`₹${stats.cartValue.toLocaleString('en-IN')}`} rawValue={stats.cartValue} max={Math.max(stats.cartValue, 10000)} color="bg-emerald-500" /></div>
                  </InsightCard>
                </div>
                <div className={`p-4 rounded-lg ${colorClasses[card.color]}`}>
                  <Icon size={24} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 font-display text-xl font-bold text-primary">Quick Start</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/admin/products" className="rounded-lg border border-primary/15 bg-primary/5 p-4 text-center transition hover:shadow-md">
            <Package className="mx-auto mb-2 text-primary" size={24} />
            <p className="font-semibold text-primary">Add Products</p>
            <p className="mt-1 text-sm text-muted-foreground">Create and manage your products</p>
          </Link>
          <Link to="/admin/suppliers" className="rounded-lg border border-accent/30 bg-accent/10 p-4 text-center transition hover:shadow-md">
            <TrendingUp className="mx-auto mb-2 text-primary" size={24} />
            <p className="font-semibold text-primary">Manage Suppliers</p>
            <p className="mt-1 text-sm text-muted-foreground">Track brands and suppliers</p>
          </Link>
          <Link to="/admin/carts" className="rounded-lg border border-secondary bg-secondary/60 p-4 text-center transition hover:shadow-md">
            <ShoppingCart className="mx-auto mb-2 text-primary" size={24} />
            <p className="font-semibold text-primary">View Active Carts</p>
            <p className="mt-1 text-sm text-muted-foreground">Open customer selections and contact them</p>
          </Link>
          <Link to="/admin/enquiries" className="rounded-lg border border-primary/15 bg-primary/5 p-4 text-center transition hover:shadow-md">
            <MessageSquare className="mx-auto mb-2 text-primary" size={24} />
            <p className="font-semibold text-primary">Live Enquiries</p>
            <p className="mt-1 text-sm text-muted-foreground">Review and reply to customer enquiries</p>
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-primary">Active carts</h2>
          <span className="inline-flex items-center gap-2 rounded-full bg-accent/20 px-3 py-1 text-sm font-medium text-primary"><ShoppingCart size={14} /> {activeCarts.length} users</span>
        </div>

        {activeCarts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active carts right now.</p>
        ) : (
          <div className="space-y-3">
            {activeCarts.map((cart) => (
              <Link to="/admin/carts" key={cart.userEmail} className="block rounded-lg border border-border bg-muted/40 p-4 hover:border-accent">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-primary">{cart.userName}</p>
                    <p className="text-xs text-muted-foreground">{cart.userEmail}</p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">{cart.items.length} items</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {cart.items.slice(0, 5).map((item) => (
                    <span key={`${cart.userEmail}-${item.id}`} className="rounded-full border border-border bg-card px-2 py-1 text-xs text-foreground/70">{item.name}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-accent/30 bg-accent/10 p-5 sm:p-6">
        <h2 className="mb-4 font-display text-xl font-bold text-primary">Features Available</h2>
        <ul className="grid grid-cols-1 gap-3 text-sm text-primary sm:grid-cols-2 sm:gap-4">
          <li>✓ Flexible product pricing (fixed or tiered)</li>
          <li>✓ Minimum Order Quantity (MOQ) toggle</li>
          <li>✓ Custom product attributes</li>
          <li>✓ Multiple product images</li>
          <li>✓ Supplier/Brand filtering</li>
          <li>✓ Advanced search functionality</li>
          <li>✓ Inventory management</li>
          <li>✓ Featured products toggle</li>
        </ul>
      </div>
    </div>
  );
}

function InsightCard({ title, subtitle, children }) {
  return <div className="animate-fade-up rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"><div className="mb-5"><h2 className="font-display text-lg font-bold text-primary">{title}</h2><p className="mt-1 text-xs text-muted-foreground">{subtitle}</p></div>{children}</div>;
}

function Legend({ color, label, value }) {
  return <div className="flex items-center justify-between gap-5"><span className="flex items-center gap-2 text-muted-foreground"><span className={`h-2.5 w-2.5 rounded-full ${color}`} />{label}</span><strong className="text-primary">{value}</strong></div>;
}

function Bar({ label, value, rawValue = value, max, color }) {
  return <div><div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><strong className="text-primary">{value}</strong></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${color} transition-all duration-1000`} style={{ width: `${Math.min(100, (Number(rawValue || 0) / max) * 100)}%` }} /></div></div>;
}
