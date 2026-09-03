import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MEDIA_BASE_URL, publicProductsAPI } from "@/admin/api";

const STORAGE_KEY = "sss_products";

const PRODUCT_SEED = [
  {
    id: "bp-01",
    slug: "digital-blood-pressure-monitor",
    name: "Digital Blood Pressure Monitor",
    category: "patient-care",
    subcategory: "BP Machines — Manual & Digital",
    short_description: "Clinical grade digital BP monitor for quick and accurate readings.",
    full_description: "A reliable blood pressure monitor built for outpatient clinics, hospitals and patient assessment rooms.",
    pack_size: "1 unit",
    unit: "Each",
    availability: "In Stock",
    featured: true,
    image: "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Display", value: "LCD digital" },
      { label: "Power", value: "Battery + AC" },
      { label: "Use Case", value: "Clinic / hospital" },
    ],
  },
  {
    id: "bp-02",
    slug: "manual-blood-pressure-monitor",
    name: "Manual Blood Pressure Monitor",
    category: "patient-care",
    subcategory: "BP Machines — Manual & Digital",
    short_description: "Robust anaeroid BP unit for routine clinical checks.",
    full_description: "An easy-to-use manual monitor with durable construction for daily patient assessment.",
    pack_size: "1 unit",
    unit: "Each",
    availability: "In Stock",
    featured: true,
    image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Type", value: "Aneroid" },
      { label: "Accuracy", value: "Clinical grade" },
      { label: "Use Case", value: "Routine checkups" },
    ],
  },
  {
    id: "gauze-01",
    slug: "sterile-gauze-swabs",
    name: "Sterile Gauze Swabs",
    category: "tapes-bandages-gauzes",
    subcategory: "Sterile Gauze Swabs",
    short_description: "Soft absorbent gauze for dressing and wound care.",
    full_description: "Designed for clean wound handling and dressing preparation in clinics and operating theatres.",
    pack_size: "100 pcs",
    unit: "Pack",
    availability: "In Stock",
    featured: true,
    image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Material", value: "Cotton gauze" },
      { label: "Sterility", value: "Sterile" },
      { label: "Usage", value: "Wound care" },
    ],
  },
  {
    id: "surg-01",
    slug: "tissue-forceps",
    name: "Tissue Forceps",
    category: "surgical-instruments",
    subcategory: "Forceps — All Types",
    short_description: "Precision tissue forceps for operating theatre procedures.",
    full_description: "High-quality stainless steel forceps built for secure handling during surgical and clinical tasks.",
    pack_size: "1 set",
    unit: "Set",
    availability: "In Stock",
    featured: true,
    image: "https://images.unsplash.com/photo-1538108149393-fbbd81895977?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Material", value: "Stainless steel" },
      { label: "Finish", value: "Satin" },
      { label: "Use Case", value: "Surgery" },
    ],
  },
  {
    id: "physio-01",
    slug: "tens-unit",
    name: "TENS Unit",
    category: "physiotherapy",
    subcategory: "Transcutaneous Electrical Nerve Stimulation",
    short_description: "Portable electrotherapy unit for pain management and rehab.",
    full_description: "A compact TENS device suitable for physiotherapy clinics and rehabilitation programs.",
    pack_size: "1 unit",
    unit: "Each",
    availability: "In Stock",
    featured: false,
    image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Mode", value: "TENS / EMS" },
      { label: "Application", value: "Pain therapy" },
      { label: "Power", value: "Rechargeable" },
    ],
  },
  {
    id: "waste-01",
    slug: "biohazard-waste-bag",
    name: "Biohazard Waste Bag",
    category: "biomedical-waste-bags",
    subcategory: "Garbage Bags",
    short_description: "Color-coded biomedical waste disposal bags for safe segregation.",
    full_description: "Durable sealed waste bags designed for safe containment of biomedical and clinical waste.",
    pack_size: "50 bags",
    unit: "Pack",
    availability: "In Stock",
    featured: true,
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Color", value: "Yellow / red" },
      { label: "Capacity", value: "High strength" },
      { label: "Use Case", value: "Waste management" },
    ],
  },
  {
    id: "sterile-01",
    slug: "steam-sterilization-indicator",
    name: "Steam Sterilization Indicator",
    category: "sterilization",
    subcategory: "Steam Indicator — Class VI",
    short_description: "Sterility assurance indicator for steam processes.",
    full_description: "A sterilization indicator that helps validate effective steam exposure and process compliance.",
    pack_size: "50 pcs",
    unit: "Pack",
    availability: "In Stock",
    featured: true,
    image: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Type", value: "Class VI indicator" },
      { label: "Use", value: "Steam sterilization" },
      { label: "Compliance", value: "Process verification" },
    ],
  },
  {
    id: "chem-01",
    slug: "hydrogen-peroxide-solution",
    name: "Hydrogen Peroxide Solution",
    category: "chemicals",
    subcategory: "Hydrogen Peroxide",
    short_description: "Disinfection solution for routine surface cleaning and sterilization support.",
    full_description: "A dependable cleaning and disinfection chemical for laboratory and healthcare use.",
    pack_size: "1 litre",
    unit: "Bottle",
    availability: "In Stock",
    featured: false,
    image: "https://images.unsplash.com/photo-1532187643603-ba119ca4109e?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Form", value: "Liquid" },
      { label: "Use", value: "Disinfection" },
      { label: "Application", value: "Clinical / lab" },
    ],
  },
  {
    id: "garment-01",
    slug: "surgical-gown",
    name: "Surgical Gown",
    category: "hospital-garments",
    subcategory: "Gown",
    short_description: "Protective surgical gown for staff safety and contamination control.",
    full_description: "Disposable or reusable gowning options for operating rooms, procedure areas and clinical support units.",
    pack_size: "10 pcs",
    unit: "Pack",
    availability: "In Stock",
    featured: false,
    image: "https://images.unsplash.com/photo-1516549656529-5e9f7b2d4de7?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Use", value: "Sterile procedures" },
      { label: "Protection", value: "Barrier coverage" },
      { label: "Fit", value: "Standard / custom" },
    ],
  },
  {
    id: "ess-01",
    slug: "patient-id-band",
    name: "Patient Identification Band",
    category: "hospital-essentials",
    subcategory: "Patient Identification Bands",
    short_description: "Comfortable patient ID band for safe identification and tracking.",
    full_description: "A practical patient identification solution for hospital wards, emergency units and clinical care settings.",
    pack_size: "100 pcs",
    unit: "Pack",
    availability: "In Stock",
    featured: false,
    image: "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1200&q=80",
    specifications: [
      { label: "Material", value: "Soft PVC" },
      { label: "Use", value: "Identification" },
      { label: "Application", value: "Hospital wards" },
    ],
  },
];

const ensureLocalProducts = () => {
  if (typeof window === "undefined") return PRODUCT_SEED;

  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(PRODUCT_SEED));
    return PRODUCT_SEED;
  }

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) && parsed.length ? parsed : PRODUCT_SEED;
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(PRODUCT_SEED));
    return PRODUCT_SEED;
  }
};

const normalizePublicProduct = (product) => {
  const firstImage = product.image || product.images?.[0]?.image_url || product.images?.[0]?.url || "";
  const image = firstImage && firstImage.startsWith("/")
    ? `${MEDIA_BASE_URL}${firstImage}`
    : firstImage;
  return {
    ...product,
    category: product.category || product.category_slug,
    image,
    images: (product.images || []).map((item) => ({
      ...item,
      image_url: item.image_url?.startsWith("/") ? `${MEDIA_BASE_URL}${item.image_url}` : item.image_url,
    })),
  };
};

export function useProducts() {
  const queryClient = useQueryClient();
  React.useEffect(() => {
    const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });
    window.addEventListener("sss-products-updated", refresh);
    return () => window.removeEventListener("sss-products-updated", refresh);
  }, [queryClient]);

  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      try {
        const response = await publicProductsAPI.getAll({ limit: 100 });
        const products = Array.isArray(response?.data) ? response.data.map(normalizePublicProduct) : [];
        return products.length ? products : ensureLocalProducts();
      } catch {
        return ensureLocalProducts();
      }
    },
    staleTime: 1000 * 60 * 5,
  });
}