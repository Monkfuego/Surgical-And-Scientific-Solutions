import React, { useState } from "react";
import { Send, CheckCircle2, Loader2 } from "lucide-react";
import { enquiriesAPI } from "../admin/api";

export default function EnquiryForm({ product, source, compact, cartItems = [] }) {
  const [form, setForm] = useState({
    name: "",
    organization: "",
    phone: "",
    email: "",
    product: product || "",
    quantity: "",
    message: "",
  });
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [error, setError] = useState("");

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim()) {
      setError("Please provide your name, phone number and email address.");
      return;
    }
    setStatus("submitting");
    setError("");

    try {
      await enquiriesAPI.submit({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        organization: form.organization.trim() || undefined,
        product: form.product.trim() || undefined,
        quantity: form.quantity.trim() || undefined,
        message: form.message.trim() || undefined,
        source: source || "contact",
        cart_items: cartItems.map((item) => ({
          productId: item.productId,
          name: item.name,
          quantity: item.quantity,
          image: item.image,
          price: item.price,
        })),
      });
      setStatus("success");
      setForm({
        name: "",
        organization: "",
        phone: "",
        email: "",
        product: product || "",
        quantity: "",
        message: "",
      });
    } catch (_err) {
      setStatus("error");
      setError("Something went wrong. Please try again or call us directly.");
    }
  };

  if (status === "success") {
    return (
      <div className={`rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center ${compact ? "" : "py-12"}`}>
        <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
        <h3 className="mt-4 font-display font-semibold text-primary">Enquiry received</h3>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Thank you. Our team will get back to you shortly with the information you requested.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-5 text-sm font-semibold text-accent hover:underline"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors placeholder:text-muted-foreground/60";

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className={compact ? "" : "grid grid-cols-1 sm:grid-cols-2 gap-4"}>
        <Field label="Full Name *">
          <input className={inputCls} value={form.name} onChange={update("name")} placeholder="Your name" required />
        </Field>
        <Field label="Organization / Hospital">
          <input className={inputCls} value={form.organization} onChange={update("organization")} placeholder="Hospital or clinic name" />
        </Field>
      </div>
      <div className={compact ? "" : "grid grid-cols-1 sm:grid-cols-2 gap-4"}>
        <Field label="Phone *">
          <input className={inputCls} value={form.phone} onChange={update("phone")} placeholder="Phone number" required />
        </Field>
        <Field label="Email *">
          <input type="email" className={inputCls} value={form.email} onChange={update("email")} placeholder="Email address" required />
        </Field>
      </div>
      <div className={compact ? "" : "grid grid-cols-1 sm:grid-cols-2 gap-4"}>
        <Field label="Product of Interest">
          <input className={inputCls} value={form.product} onChange={update("product")} placeholder="Product name" />
        </Field>
        <Field label="Quantity">
          <input className={inputCls} value={form.quantity} onChange={update("quantity")} placeholder="Estimated quantity" />
        </Field>
      </div>
      <Field label="Message">
        <textarea
          className={inputCls + " min-h-[96px] resize-y"}
          value={form.message}
          onChange={update("message")}
          placeholder="Tell us what you need — specifications, sizes, delivery timeline…"
        />
      </Field>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex items-center justify-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors disabled:opacity-60 w-full sm:w-auto"
      >
        {status === "submitting" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Sending…
          </>
        ) : (
          <>
            <Send className="h-4 w-4" /> Send Enquiry
          </>
        )}
      </button>
    </form>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="label-caps text-muted-foreground mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}