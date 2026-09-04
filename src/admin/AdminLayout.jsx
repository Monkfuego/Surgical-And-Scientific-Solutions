import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LogOut, LayoutDashboard, Package, Settings, Menu, X, ArrowLeft, Image, ShoppingCart, Tags, Inbox, FileText } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useAuth } from '../lib/AuthContext';

export function AdminLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  const navItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/suppliers', icon: Settings, label: 'Suppliers' },
    { path: '/admin/products', icon: Package, label: 'Products' },
    { path: '/admin/categories', icon: Tags, label: 'Categories' },
    { path: '/admin/hero', icon: Image, label: 'Hero Images' },
    { path: '/admin/brochure', icon: FileText, label: 'Brochure' },
    { path: '/admin/carts', icon: ShoppingCart, label: 'Active Carts' },
    { path: '/admin/enquiries', icon: Inbox, label: 'Enquiries' },
  ];

  const isActive = (path) => path === '/admin' ? location.pathname === path : location.pathname.startsWith(path);

  const navigation = (
    <nav className="p-3 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive(item.path) ? 'bg-accent/15 text-primary border-l-4 border-accent' : 'text-foreground/70 hover:bg-muted hover:text-primary'}`}>
            <Icon size={19} />
            <span className="font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      <div className={`fixed inset-0 z-40 bg-primary/30 backdrop-blur-sm transition-opacity lg:hidden ${mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`} onClick={() => setMobileOpen(false)} />
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-card shadow-xl transition-transform lg:sticky lg:top-0 lg:h-screen lg:z-auto lg:w-64 lg:translate-x-0 lg:shadow-none ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-start justify-between border-b border-border p-5">
          <div>
            <h1 className="font-display text-xl font-bold text-primary">Admin Panel</h1>
            <p className="mt-1 text-xs text-muted-foreground">Surgical &amp; Scientific Solutions</p>
          </div>
          <button onClick={() => setMobileOpen(false)} className="rounded-md p-2 text-muted-foreground hover:bg-muted lg:hidden" aria-label="Close admin menu"><X size={18} /></button>
        </div>
        {navigation}
        <div className="mt-auto border-t border-border bg-card p-4">
          <Link to="/" onClick={() => setMobileOpen(false)} className="mb-2 flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-primary"><ArrowLeft size={16} /> View website</Link>
          <Button onClick={handleLogout} variant="outline" className="w-full flex items-center justify-center gap-2 border-border text-primary hover:bg-muted">
            <LogOut size={18} />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 border-b border-border bg-card/95 shadow-sm backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6 sm:py-4">
            <button onClick={() => setMobileOpen(true)} className="rounded-md p-2 text-primary hover:bg-muted lg:hidden" aria-label="Open admin menu"><Menu size={21} /></button>
            <div>
              <p className="label-caps text-accent">Management console</p>
              <h2 className="font-display text-xl font-bold text-primary sm:text-2xl">{navItems.find((item) => isActive(item.path))?.label || 'Dashboard'}</h2>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="mx-auto w-full max-w-7xl p-4 sm:p-6">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
