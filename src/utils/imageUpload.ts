/**
 * Image upload and compression utility for Foodio
 * Compresses customer/partner photos to web-optimized data URLs
 * to ensure fast loading and fit well within Firestore document limits (<100KB).
 */

export interface ProcessedImageResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

/**
 * Compress an image file to a lightweight data URL
 */
export async function compressImageFile(
  file: File,
  maxWidth = 800,
  maxHeight = 600,
  quality = 0.8
): Promise<ProcessedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selected file is not an image.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.onload = e => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate aspect-ratio scale
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Convert to webp or jpeg
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const sizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);

        resolve({
          dataUrl,
          sizeKb,
          width,
          height,
        });
      };

      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Rich curated food photo catalog categorized for Bangladesh restaurants
 */
export const CURATED_FOOD_GALLERY = [
  {
    category: 'Burgers & Fast Food',
    items: [
      { name: 'Smoky Beef Burger', url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },
      { name: 'Crispy Zinger Chicken', url: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=600&q=80' },
      { name: 'Double Cheese Slider', url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80' },
      { name: 'Loaded French Fries', url: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80' },
    ],
  },
  {
    category: 'Biryani & Kacchi',
    items: [
      { name: 'Mutton Kacchi Biryani', url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80' },
      { name: 'Chicken Dum Biryani', url: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=600&q=80' },
      { name: 'Beef Tehari', url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80' },
      { name: 'Shahi Polao & Roast', url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80' },
    ],
  },
  {
    category: 'Pizza & Italian',
    items: [
      { name: 'Cheesy Pepperoni Pizza', url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80' },
      { name: 'Four Cheese Margherita', url: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=600&q=80' },
      { name: 'Creamy White Sauce Pasta', url: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281691?auto=format&fit=crop&w=600&q=80' },
      { name: 'Oven Baked Pasta', url: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80' },
    ],
  },
  {
    category: 'Grill, Kebab & Chaat',
    items: [
      { name: 'Chicken Seekh Kebab', url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80' },
      { name: 'Spicy Shawarma Wrap', url: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=600&q=80' },
      { name: 'Crispy Fuchka / Panipuri', url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80' },
      { name: 'Tandoori Naan & Chicken', url: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80' },
    ],
  },
  {
    category: 'Beverages & Desserts',
    items: [
      { name: 'Cold Chocolate Milkshake', url: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80' },
      { name: 'Fresh Mint Lemonade', url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80' },
      { name: 'Sweet Bengali Rosogolla', url: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=600&q=80' },
      { name: 'Falooda with Kulfi', url: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80' },
    ],
  },
];

/**
 * Compress a logo while keeping transparency (PNG). Falls back to WebP if the PNG is too large.
 * Only raster images are accepted (SVG is rejected on purpose to avoid script injection).
 */
export async function compressLogoFile(
  file: File,
  maxWidth = 640,
  maxHeight = 240,
  maxKb = 400
): Promise<ProcessedImageResult> {
  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
    throw new Error('Please choose a PNG, JPG or WebP image.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image is too large (max 8 MB).');
  }
  const dataUrl: string = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('Failed to read file.'));
    r.onload = () => resolve(r.result as string);
    r.readAsDataURL(file);
  });
  const img: HTMLImageElement = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onerror = () => reject(new Error('Failed to load image.'));
    i.onload = () => resolve(i);
    i.src = dataUrl;
  });
  const ratio = Math.min(1, maxWidth / img.width, maxHeight / img.height);
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable.');
  ctx.drawImage(img, 0, 0, width, height);

  let out = canvas.toDataURL('image/png');
  const kb = (s: string) => Math.round((s.length * 3) / 4 / 1024);
  if (kb(out) > maxKb) out = canvas.toDataURL('image/webp', 0.9);
  if (kb(out) > maxKb) out = canvas.toDataURL('image/webp', 0.7);
  if (kb(out) > maxKb) throw new Error('Logo is too detailed/large. Please use a simpler or smaller image.');
  return { dataUrl: out, sizeKb: kb(out), width, height };
}
