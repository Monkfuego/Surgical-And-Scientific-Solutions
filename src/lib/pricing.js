// Wholesale pricing helpers for the SSS B2B catalogue.

export function formatINR(amount) {
  if (amount == null || isNaN(amount) || amount === "") return "—";
  return "₹" + Number(amount).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2,
  });
}

// Returns the discount tier applicable for a given quantity.
export function getDiscountTier(qty, tiers) {
  if (!tiers || tiers.length === 0) return null;
  const sorted = [...tiers].sort((a, b) => a.min_qty - b.min_qty);
  let applicable = null;
  for (const t of sorted) {
    if (qty >= t.min_qty) applicable = t;
    else break;
  }
  return applicable;
}

// Returns the next tier the customer can unlock by increasing quantity.
export function nextTier(qty, tiers) {
  if (!tiers || tiers.length === 0) return null;
  const sorted = [...tiers].sort((a, b) => a.min_qty - b.min_qty);
  return sorted.find((t) => t.min_qty > qty) || null;
}

// Computes the wholesale unit price, discount percent and line total for a variant.
export function getWholesalePrice(mrp, qty, tiers) {
  if (mrp == null || mrp === "" || isNaN(Number(mrp))) {
    return { unitPrice: null, discountPercent: 0, lineTotal: null, hasDiscount: false };
  }
  const tier = getDiscountTier(qty, tiers);
  const discountPercent = tier ? Number(tier.discount_percent) || 0 : 0;
  const unitPrice = Number(mrp) * (1 - discountPercent / 100);
  const lineTotal = unitPrice * qty;
  return { unitPrice, discountPercent, lineTotal, hasDiscount: discountPercent > 0 };
}

// Default wholesale discount tiers used when a product has none defined.
export const DEFAULT_DISCOUNT_TIERS = [
  { min_qty: 1, discount_percent: 1 },
  { min_qty: 5, discount_percent: 2 },
  { min_qty: 10, discount_percent: 3.5 },
];