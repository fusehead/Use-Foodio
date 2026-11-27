import { MenuItem } from '../types';
import { cleanVariants, groupBySize, splitSizeName } from './menuSizes';

/** One dish as it will be stored (the store adds id / restaurantId / restaurantName). */
export type MenuCsvRow = Omit<MenuItem, 'id' | 'restaurantId' | 'restaurantName'>;

export interface MenuCsvIssue {
  /** 1-based line number as seen in Excel / a text editor (header is line 1). */
  line: number;
  message: string;
}

export interface MenuCsvParseResult {
  items: MenuCsvRow[];
  issues: MenuCsvIssue[];
  /** Number of data rows found (header and empty lines excluded). */
  totalRows: number;
}

/** Column order used by the downloadable template. */
export const MENU_CSV_HEADERS = [
  'category',
  'name',
  'price',
  'description',
  'dietary',
  'spicy',
  'popular',
  'image',
  'sizes',
] as const;

export const MENU_CSV_TEMPLATE =
  MENU_CSV_HEADERS.join(',') +
  '\n' +
  [
    // Sizes in one cell:  label=price|label=price   (price column can stay empty)
    'Pizza,BBQ Pizza,,"Chicken, onion and BBQ sauce",non-veg,no,yes,,"8""=330|10""=380|12""=470"',
    // Or: one row per size named "Dish (size)" - rows of the same dish are merged into one dish with sizes
    'Pizza,"Italiano Pizza (8"")",380,"Chicken, capsicum and cheese",non-veg,no,no,,',
    'Pizza,"Italiano Pizza (10"")",480,"Chicken, capsicum and cheese",non-veg,no,no,,',
    'Drinks,Lemonade,100,Fresh lemon drink,veg,no,no,,',
    'Set Menus,Set Menu 1,250,"Egg Fried Rice, Crispy Chicken, Chinese Vegetable, Coleslaw Salad",non-veg,no,yes,,',
  ].join('\n') +
  '\n';

const HEADER_ALIASES: Record<(typeof MENU_CSV_HEADERS)[number], string[]> = {
  category: ['category', 'menu category', 'section'],
  name: ['name', 'dish', 'item', 'dish name', 'item name'],
  price: ['price', 'price (৳)', 'price in ৳', 'price (tk)', 'taka'],
  description: ['description', 'details'],
  dietary: ['dietary', 'diet', 'veg/non-veg'],
  spicy: ['spicy', 'hot'],
  popular: ['popular', 'featured'],
  image: ['image', 'image url', 'photo'],
  sizes: ['sizes', 'size', 'variants', 'portions'],
};

/** RFC-4180 style parser: quoted fields, "" escapes, CRLF/LF, optional BOM. */
export function parseCsvText(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');

  // Some spreadsheet locales save with ";" instead of ","
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const delimiter = firstLine.includes(',') ? ',' : firstLine.includes(';') ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

function toAsciiDigits(value: string): string {
  return value.replace(/[০-৯]/g, d => String(BN_DIGITS.indexOf(d)));
}

function parsePrice(raw: string): number | null {
  const cleaned = toAsciiDigits(raw)
    .replace(/৳|tk\.?|taka|bdt|,|\s/gi, '')
    .trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

function parseBool(raw: string): boolean {
  return /^(yes|y|true|1|হ্যাঁ|হ্যা)$/i.test(raw.trim());
}

/** 'label=price|label=price' (also accepts ':' between label and price). */
function parseSizes(raw: string) {
  if (!raw.trim()) return [];
  return cleanVariants(
    raw
      .split('|')
      .map((part, i) => {
        const m = part.trim().match(/^(.*?)\s*[=:]\s*([^=:]+)$/);
        return m ? { id: `v${i}`, label: m[1].trim(), price: parsePrice(m[2]) ?? 0 } : { id: `v${i}`, label: '', price: 0 };
      })
  );
}

function parseDietary(raw: string): 'veg' | 'non-veg' {
  const v = raw.trim().toLowerCase().replace(/[\s_]+/g, '-');
  if (v === 'veg' || v === 'vegetarian') return 'veg';
  return 'non-veg';
}

/**
 * Parse CSV text into validated menu rows.
 * `existing` is the restaurant's current menu: rows whose category + name already exist are skipped,
 * so importing the same file twice never creates duplicates.
 */
export function parseMenuCsv(
  text: string,
  existing: Pick<MenuItem, 'name' | 'category'>[] = []
): MenuCsvParseResult {
  const table = parseCsvText(text).filter(r => r.some(c => c.trim() !== ''));
  const result: MenuCsvParseResult = { items: [], issues: [], totalRows: 0 };

  if (table.length === 0) {
    result.issues.push({ line: 1, message: 'The file is empty.' });
    return result;
  }

  // Map header names to column indexes
  const header = table[0].map(h => h.trim().toLowerCase());
  const col: Partial<Record<(typeof MENU_CSV_HEADERS)[number], number>> = {};
  (Object.keys(HEADER_ALIASES) as (keyof typeof HEADER_ALIASES)[]).forEach(key => {
    const idx = header.findIndex(h => HEADER_ALIASES[key].includes(h));
    if (idx >= 0) col[key] = idx;
  });

  const missing = (['category', 'name', 'price'] as const).filter(k => col[k] === undefined);
  if (missing.length > 0) {
    result.issues.push({
      line: 1,
      message: `Missing required column(s): ${missing.join(', ')}. First row must be: ${MENU_CSV_HEADERS.join(',')}`,
    });
    return result;
  }

  const get = (row: string[], key: keyof typeof HEADER_ALIASES): string => {
    const idx = col[key];
    return idx === undefined ? '' : (row[idx] ?? '').trim();
  };

  const keyOf = (category: string, name: string) => `${category.trim().toLowerCase()}|${name.trim().toLowerCase()}`;
  const seen = new Set(existing.map(e => keyOf(e.category, e.name)));
  // dish names with any "(size)" suffix removed, so "BBQ Pizza (8")" is skipped when "BBQ Pizza" already exists
  const seenBase = new Set(existing.map(e => keyOf(e.category, splitSizeName(e.name)?.base ?? e.name)));

  for (let r = 1; r < table.length; r++) {
    const row = table[r];
    const line = r + 1;
    result.totalRows++;

    const name = get(row, 'name');
    const category = get(row, 'category');
    const sizes = parseSizes(get(row, 'sizes'));
    const price = sizes.length > 0 ? sizes[0].price : parsePrice(get(row, 'price'));

    if (!name) {
      result.issues.push({ line, message: 'Dish name is empty.' });
      continue;
    }
    if (!category) {
      result.issues.push({ line, message: `"${name}": category is empty.` });
      continue;
    }
    if (price === null) {
      result.issues.push({ line, message: `"${name}": price must be a number greater than 0.` });
      continue;
    }

    const key = keyOf(category, name);
    const sizeSplit = splitSizeName(name);
    const baseKey = sizeSplit ? keyOf(category, sizeSplit.base) : null;
    if (seen.has(key) || (baseKey && seenBase.has(baseKey))) {
      result.issues.push({ line, message: `"${name}" is already in "${category}", skipped.` });
      continue;
    }
    seen.add(key);

    result.items.push({
      name,
      category,
      price,
      description: get(row, 'description'),
      image: get(row, 'image'),
      dietary: parseDietary(get(row, 'dietary')),
      spicy: parseBool(get(row, 'spicy')),
      popular: parseBool(get(row, 'popular')),
      ...(sizes.length > 0 ? { variants: sizes } : {}),
    });
  }

  // "BBQ Pizza (8")" + "BBQ Pizza (10")" + ...  ->  one "BBQ Pizza" with sizes
  result.items = groupBySize(result.items);

  return result;
}
