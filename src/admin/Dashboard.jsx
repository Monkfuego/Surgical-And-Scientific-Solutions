import React, { useState, useEffect } from 'react';
import { productsAPI, suppliersAPI, categoriesAPI, enquiriesAPI } from './api';
import { Package, Users, MessageSquare, TrendingUp, ShoppingCart, IndianRupee } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Dashboard() {
  const [stats, setStats] = useState({ totalProducts: 0, totalSuppliers: 0, totalCategories: 0, newEnquiries: 0, activeCarts: 0, cartValue: 0, cartItems: 0 });
  const [activeCarts, setActiveCarts] = useState([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [products, suppliers, categories, enquiries] = await Promise.all([
          productsAPI.getAll({ limit: 1 }),
          suppliersAPI.getAll(1, 1),
          categoriesAPI.getAll(),
          enquiriesAPI.getAll({ status: 'submitted', limit: 1 }).catch(() => null),
        ]);

        setStats((current) => ({
          ...current,
          totalProducts:           products?.data?.pagination?.total || 0,
          totalSuppliers:           suppliers?.data?.pagination?.total || 0,
          totalCategories:           Array.isArray(categories?.data) ? categories.data.length : 0,
          newEnquiries:           enquiries?.data?.pagination?.total || 0,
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

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold text-primary sm:text-3xl">Welcome to Admin Panel</h1><p className="mt-1 text-sm text-muted-foreground">Monitor your catalogue and customer activity.</p></div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          const colorClasses = { blue: 'bg-primary/10 text-primary', green: 'bg-accent/20 text-primary', purple: 'bg-secondary text-primary', gold: 'bg-accent/30 text-primary' };

          return (
            <div key={idx} className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                  <p className="mt-2 text-3xl font-bold text-primary">{card.value}</p>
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
