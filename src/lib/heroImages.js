export const HERO_IMAGES_KEY = "sss_hero_images";

export const DEFAULT_HERO_IMAGES = [
  {
    id: "hero-1",
    url: "https://images.unsplash.com/photo-1538108149393-fbbd81895977?auto=format&fit=crop&w=1800&q=85",
    alt: "Modern clinical equipment",
  },
  {
    id: "hero-2",
    url: "https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1800&q=85",
    alt: "Healthcare professional at work",
  },
  {
    id: "hero-3",
    url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1800&q=85",
    alt: "Hospital supply and laboratory equipment",
  },
];

export function getHeroImages() {
  if (typeof window === "undefined") return DEFAULT_HERO_IMAGES;
  try {
    const stored = localStorage.getItem(HERO_IMAGES_KEY);
    if (!stored) {
      localStorage.setItem(HERO_IMAGES_KEY, JSON.stringify(DEFAULT_HERO_IMAGES));
      return DEFAULT_HERO_IMAGES;
    }
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_HERO_IMAGES;
  } catch {
    localStorage.setItem(HERO_IMAGES_KEY, JSON.stringify(DEFAULT_HERO_IMAGES));
    return DEFAULT_HERO_IMAGES;
  }
}

export function saveHeroImages(images) {
  if (typeof window === "undefined") return;
  localStorage.setItem(HERO_IMAGES_KEY, JSON.stringify(images));
  window.dispatchEvent(new Event("sss-hero-images-updated"));
}
