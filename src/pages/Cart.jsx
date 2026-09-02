import React from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, ArrowRight, ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/cartContext";

export default function Cart() {
  const { buyItems, buySubtotal, updateQty, remove } = useCart();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="mb-8">
        <p className="label-caps text-accent">Your selection</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-primary sm:text-4xl">Shopping cart</h1>
        <p className="mt-2 text-muted-foreground">Review quantities before requesting a quote or proceeding with procurement.</p>
      </div>

      {buyItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-20 text-center">
          <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <h2 className="mt-4 font-display text-xl font-semibold text-primary">Your cart is empty</h2>
          <Link to="/products" className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">Browse products <ArrowRight size={16} /></Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {buyItems.map((item) => (
              <div key={item.id} className="flex gap-3 rounded-xl border border-border bg-card p-3 sm:gap-4 sm:p-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:h-24 sm:w-24">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-muted-foreground">SSS</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={`/products/${item.slug}`} className="font-display font-semibold text-primary hover:text-accent">{item.name}</Link>
                  <p className="mt-1 text-xs text-muted-foreground">{item.brand}</p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex items-center rounded-md border border-border">
                      <button type="button" onClick={() => updateQty(item.id, item.quantity - 1)} className="p-2 text-primary hover:bg-muted" aria-label="Decrease quantity"><Minus size={14} /></button>
                      <span className="min-w-8 text-center text-sm">{item.quantity}</span>
                      <button type="button" onClick={() => updateQty(item.id, item.quantity + 1)} className="p-2 text-primary hover:bg-muted" aria-label="Increase quantity"><Plus size={14} /></button>
                    </div>
                    <button type="button" onClick={() => remove(item.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-destructive hover:underline"><Trash2 size={14} /> Remove</button>
                  </div>
                </div>
                <div className="text-right text-sm font-semibold text-primary">₹{(Number(item.price || 0) * item.quantity).toLocaleString("en-IN")}</div>
              </div>
            ))}
          </div>
          <aside className="h-fit rounded-xl border border-border bg-card p-5 shadow-sm">
            <h2 className="font-display text-xl font-bold text-primary">Cart summary</h2>
            <div className="mt-5 flex justify-between border-t border-border pt-4 text-sm"><span className="text-muted-foreground">Subtotal</span><strong className="text-primary">₹{buySubtotal.toLocaleString("en-IN")}</strong></div>
            <Link to="/request-quote" className="mt-5 flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-3 text-sm font-semibold text-primary">Request a quote <ArrowRight size={16} /></Link>
          </aside>
        </div>
      )}
    </div>
  );
}
