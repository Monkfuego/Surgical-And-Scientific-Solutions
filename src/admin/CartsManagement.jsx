import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, Phone, ShoppingCart } from "lucide-react";

function readCarts() {
  try {
    const items = JSON.parse(localStorage.getItem("sss_cart_v1") || "[]");
    return Object.values(items.reduce((groups, item) => {
      const email = item.userEmail || "guest@example.com";
      groups[email] ||= { userEmail: email, userName: item.userName || "Guest", items: [] };
      groups[email].items.push(item);
      return groups;
    }, {}));
  } catch {
    return [];
  }
}

export function CartsManagement() {
  const [carts, setCarts] = useState(readCarts);
  const [selectedEmail, setSelectedEmail] = useState(null);

  useEffect(() => {
    const refresh = () => setCarts(readCarts());
    window.addEventListener("storage", refresh);
    window.addEventListener("sss-cart-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("sss-cart-updated", refresh);
    };
  }, []);

  const selected = useMemo(() => carts.find((cart) => cart.userEmail === selectedEmail), [carts, selectedEmail]);

  return (
    <div className="space-y-6">
      <div><p className="label-caps text-accent">Customer activity</p><h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Active carts</h1><p className="mt-1 text-sm text-muted-foreground">Review guest and signed-in customer selections before calling them.</p></div>
      {selected ? (
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <button type="button" onClick={() => setSelectedEmail(null)} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-accent"><ArrowLeft size={16} /> All active carts</button>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div><h2 className="font-display text-xl font-bold text-primary">{selected.userName}</h2><p className="text-sm text-muted-foreground">{selected.userEmail}</p></div>
            <div className="flex gap-2">{selected.userEmail !== "guest@example.com" && <a href={`mailto:${selected.userEmail}`} className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-xs font-semibold text-primary"><Mail size={14} /> Email</a>}<a href="tel:+917877306409" className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold text-primary"><Phone size={14} /> Call</a></div>
          </div>
          <div className="mt-5 space-y-3">{selected.items.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3"><div className="h-14 w-14 shrink-0 overflow-hidden rounded bg-muted">{item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}</div><div className="min-w-0 flex-1"><p className="truncate font-semibold text-primary">{item.name}</p><p className="text-xs text-muted-foreground">Quantity: {item.quantity}</p></div><p className="text-sm font-semibold text-primary">₹{(Number(item.price || 0) * item.quantity).toLocaleString("en-IN")}</p></div>)}</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {carts.length ? carts.map((cart) => <button type="button" key={cart.userEmail} onClick={() => setSelectedEmail(cart.userEmail)} className="rounded-xl border border-border bg-card p-5 text-left shadow-sm transition hover:border-accent hover:shadow-md"><div className="flex items-start justify-between gap-3"><div><h2 className="font-display font-semibold text-primary">{cart.userName}</h2><p className="text-xs text-muted-foreground">{cart.userEmail}</p></div><ShoppingCart className="text-accent" size={20} /></div><p className="mt-4 text-sm text-foreground/70">{cart.items.length} line item{cart.items.length === 1 ? "" : "s"} · ₹{cart.items.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0).toLocaleString("en-IN")}</p><p className="mt-3 text-xs font-semibold text-accent">Open cart details →</p></button>) : <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">No active carts found.</div>}
        </div>
      )}
    </div>
  );
}
