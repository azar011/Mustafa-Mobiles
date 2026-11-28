/**
 * Curated high-resolution photography for Mustafa Mobile
 * Realistic mobile repair, workshop, technician, and device imagery.
 */

export const SHOP_GOOGLE_MAPS = {
  name: "Mustafa Mobiles",
  address:
    "No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli, Tamil Nadu - 620020",
  phone: "+91 63801 66056",
  coordinates: {
    lat: 10.7868911,
    lng: 78.7003777,
  },
  shareUrl: "https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6",
  embedUrl: "https://maps.google.com/maps?q=10.7868911,78.7003777&z=17&output=embed",
};

export const HERO_TECHNICIAN_IMAGE =
  "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=1200&q=80";

export const WORKSHOP_DESK_IMAGE =
  "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80";

export const SERVICE_IMAGES: Record<string, string> = {
  // 1. Display Replacement
  "display-replacement":
    "https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=800&q=80",
  // 2. Battery Replacement
  "battery-replacement":
    "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=800&q=80",
  // 3. Charging Problem
  "charging-problem":
    "https://images.unsplash.com/photo-1588508065123-287b28e013da?auto=format&fit=crop&w=800&q=80",
  // 4. Speaker Repair
  "speaker-repair":
    "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80",
  // 5. Microphone Repair
  "microphone-repair":
    "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
  // 6. Camera Repair
  "camera-repair":
    "https://images.unsplash.com/photo-1520333789090-1afc82db536a?auto=format&fit=crop&w=800&q=80",
  // 7. Software Installation
  "software-installation":
    "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80",
  // 8. Software Troubleshooting
  "software-troubleshooting":
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80",
  // 9. Water Damage
  "water-damage":
    "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=800&q=80",
  // 10. Back Panel Replacement
  "back-panel-replacement":
    "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80",
  // 11. General Service
  "general-service":
    "https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80",
  // 12. Other Issues / Motherboard
  "other-issues":
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
};

export const PRODUCT_FALLBACK_IMAGES: Record<string, string> = {
  smartphones:
    "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=800&q=80",
  chargers:
    "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80",
  headphones:
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
  earphones:
    "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80",
  powerbanks:
    "https://images.unsplash.com/photo-1609592424109-dd9892f1b177?auto=format&fit=crop&w=800&q=80",
  covers:
    "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
  protectors:
    "https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80",
  default:
    "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
};

/**
 * Returns a high-res relevant photograph for any service slug or name
 * If a custom image URL was uploaded or saved by admin (in svc.icon or customImage), it takes top priority.
 */
export function getServiceImage(slugOrName?: string, customImage?: string | null): string {
  // 1. Direct custom image URL from database
  if (customImage && (customImage.startsWith("http://") || customImage.startsWith("https://") || customImage.startsWith("/"))) {
    return customImage;
  }
  // 2. If slugOrName itself is a full URL or path
  if (slugOrName && (slugOrName.startsWith("http://") || slugOrName.startsWith("https://") || slugOrName.startsWith("/"))) {
    return slugOrName;
  }

  if (!slugOrName) return HERO_TECHNICIAN_IMAGE;
  const key = slugOrName.toLowerCase().trim().replace(/\s+/g, "-");

  if (SERVICE_IMAGES[key]) {
    return SERVICE_IMAGES[key];
  }

  // Partial matches
  if (key.includes("display") || key.includes("screen")) return SERVICE_IMAGES["display-replacement"];
  if (key.includes("battery")) return SERVICE_IMAGES["battery-replacement"];
  if (key.includes("charging") || key.includes("port")) return SERVICE_IMAGES["charging-problem"];
  if (key.includes("speaker")) return SERVICE_IMAGES["speaker-repair"];
  if (key.includes("mic")) return SERVICE_IMAGES["microphone-repair"];
  if (key.includes("camera") || key.includes("lens")) return SERVICE_IMAGES["camera-repair"];
  if (key.includes("water") || key.includes("liquid")) return SERVICE_IMAGES["water-damage"];
  if (key.includes("software") || key.includes("flash")) return SERVICE_IMAGES["software-installation"];
  if (key.includes("back") || key.includes("glass")) return SERVICE_IMAGES["back-panel-replacement"];
  if (key.includes("motherboard") || key.includes("ic")) return SERVICE_IMAGES["other-issues"];

  return SERVICE_IMAGES["general-service"];
}

/**
 * Returns a fallback product image if URL is missing
 */
export function getProductImage(categorySlug?: string): string {
  if (!categorySlug) return PRODUCT_FALLBACK_IMAGES.default;
  const key = categorySlug.toLowerCase().trim();
  return PRODUCT_FALLBACK_IMAGES[key] || PRODUCT_FALLBACK_IMAGES.default;
}
