import { MenuItemVariant } from '../types';

/** Anything that looks like a size / portion: 8", 10 inch, 6 pcs, S/M/L, Small, Half, Full ... */
const SIZE_LABEL_RE =
  /^(\d+(\.\d+)?\s*(["”″']|inch(es)?|in|pcs?|pieces?|gm|g|ml|ltr|l|kg)?|xs|s|m|l|xl|xxl|mini|small|medium|large|regular|half|full|single|double|family|party|jumbo|big)$/i;

/** "BBQ Pizza (10")" -> { base: "BBQ Pizza", label: '10"' }.  Returns null when the name has no size suffix. */
export function splitSizeName(name: string): { base: string; label: string } | null {
  const m = name.trim().match(/^(.*?)\s*\(\s*([^()]+?)\s*\)\s*$/);
  if (!m || !m[1].trim()) return null;
  const label = m[2].trim();
  if (!SIZE_LABEL_RE.test(label)) return null;
  return { base: m[1].trim(), label };
}

export interface SizeGroupable {
  name: string;
  category: string;
  price: number;
  description?: string;
  image?: string;
  popular?: boolean;
  spicy?: boolean;
  variants?: MenuItemVariant[];
}

/** Keep only valid, unique-label sizes, cheapest first. */
export function cleanVariants(list?: MenuItemVariant[]): MenuItemVariant[] {
  const seen = new Set<string>();
  const out: MenuItemVariant[] = [];
  (list || []).forEach((v, i) => {
    const label = (v.label || '').trim();
    const price = Number(v.price);
    if (!label || !Number.isFinite(price) || price <= 0) return;
    const key = label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const slug = key.replace(/[^a-z0-9]+/g, '') || `v${i}`;
    out.push({ id: `${slug}-${out.length}`, label, price });
  });
  return out.sort((a, b) => a.price - b.price);
}

/**
 * Merge rows like "BBQ Pizza (8")", "BBQ Pizza (10")", "BBQ Pizza (12")" (same category) into ONE dish
 * "BBQ Pizza" with sizes. A dish with only one size row is left untouched.
 */
export function groupBySize<T extends SizeGroupable>(items: T[]): T[] {
  const groups = new Map<string, { idx: number; label: string; item: T }[]>();
  items.forEach((item, idx) => {
    if (item.variants && item.variants.length > 0) return;
    const sp = splitSizeName(item.name);
    if (!sp) return;
    const key = `${item.category.trim().toLowerCase()}|${sp.base.toLowerCase()}`;
    const list = groups.get(key) || [];
    list.push({ idx, label: sp.label, item });
    groups.set(key, list);
  });

  const drop = new Set<number>();
  const replace = new Map<number, T>();

  groups.forEach(list => {
    const variants = cleanVariants(list.map(g => ({ id: '', label: g.label, price: g.item.price })));
    if (variants.length < 2) return;
    const first = list[0].item;
    const base = splitSizeName(first.name)!.base;
    const merged: T = {
      ...first,
      name: base,
      price: variants[0].price,
      variants,
      description: list.map(g => g.item.description).find(d => d && d.trim()) || first.description,
      image: list.map(g => g.item.image).find(i => i && i.trim()) || first.image,
      popular: list.some(g => g.item.popular),
      spicy: list.some(g => g.item.spicy),
    };
    replace.set(list[0].idx, merged);
    list.slice(1).forEach(g => drop.add(g.idx));
  });

  const result: T[] = [];
  items.forEach((it, i) => {
    if (drop.has(i)) return;
    result.push(replace.get(i) || it);
  });
  return result;
}
