/**
 * The restaurant portal edits PartnerMenuItem; the customers (and the admin) read MenuItem from the restaurant document in Firestore.
 * These two helpers convert between them WITHOUT losing the fields only one side knows (sizes, veg / non-veg, spicy ... set by the admin).
 */
import type { MenuItem, PartnerMenuItem } from '../types';

/** public dish -> what the restaurant portal shows */
export function toPartnerItem(m: MenuItem): PartnerMenuItem {
  const hasSale = typeof m.originalPrice === 'number' && m.originalPrice > m.price;
  return {
    id: m.id,
    restaurantId: m.restaurantId,
    name: m.name,
    description: m.description,
    category: m.category,
    image: m.image,
    price: hasSale ? (m.originalPrice as number) : m.price,
    discountPrice: hasSale ? m.price : undefined,
    preparationTime: m.prepTime || 15,
    available: m.available !== false,
    featured: Boolean(m.popular),
  };
}

/** restaurant portal dish -> the public dish customers see. `existing` keeps what the portal does not edit. */
export function toPublicItem(p: PartnerMenuItem, existing: MenuItem | undefined, restaurantId: string, restaurantName: string): MenuItem {
  const sale = typeof p.discountPrice === 'number' && p.discountPrice > 0 && p.discountPrice < p.price;
  const out: MenuItem = {
    ...(existing || { dietary: 'non-veg' as const }),
    id: p.id,
    restaurantId,
    restaurantName,
    name: p.name.trim(),
    description: p.description.trim(),
    category: p.category,
    image: p.image,
    price: sale ? (p.discountPrice as number) : p.price,
    popular: !!p.featured,
    available: p.available !== false,
    prepTime: p.preparationTime || 15,
  };
  if (sale) out.originalPrice = p.price;
  else delete out.originalPrice;
  // a dish with sizes keeps its sizes: the "from" price is the cheapest size
  if (out.variants && out.variants.length > 0) out.price = Math.min(...out.variants.map(v => v.price));
  return out;
}
