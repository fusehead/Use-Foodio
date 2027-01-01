import React, { useState } from 'react';
import { getStoredRestaurants, updateRestaurant } from '../../services/restaurantStorage';

const url = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=80`;
// first match wins, so the more exact words come first
// Whole words only: "Platter" must not match "latte", nor "Steak" match "tea". Plurals are allowed.
const w = (words: string) => new RegExp(`(^|[^a-z])(${words})(s|es)?($|[^a-z])`, 'i');
const RULES: [RegExp, string][] = [
  [/fuch?ka|chotpoti|phuchka|ফুচকা|চটপটি/i, '1601050690597-df0568f70950'],
  [w('falooda|faluda'), '1563805042-7684c019e1cb'],
  [w('set|platter|combo|meal|set ?menu|rice ?bowl'), '1546833999-b9f581a1996d'],
  [w('pizza'), '1513104890138-7c749659a591'],
  [w('pasta|macaroni|lasagne?|lasagna'), '1621996346565-e3d5d6281691'],
  [w('chow ?mein|noodle|ramen|chopsuey'), '1585032226651-759b368d7246'],
  [w('kacchi|biryani|biriyani'), '1563379091339-03b21ab4a4f8'],
  [w('tehari'), '1589302168068-964664d93dc0'],
  [w('burger|slider'), '1568901346375-23c9450c58cd'],
  [w('shawarma|wrap|roll|sandwich|sub'), '1529006557810-274b9b2fc783'],
  [w('kebab|kabab|grill|bbq|tikka|steak'), '1555939594-58d7cb561ad1'],
  [w('naan|paratha|tandoori'), '1626777552726-4a6b54c97e46'],
  [w('chicken|wing|fry|fries|fried|lollipop|nugget|drumstick'), '1562967914-608f82629710'],
  [w('rice|polao|khichuri|curry|beef|mutton'), '1546833999-b9f581a1996d'],
  [w('shake|milkshake|coffee|latte|mocha|frappe|lassi'), '1572490122747-3968b75cc699'],
  [w('lemonade|lemon|juice|mojito|drink|water|soda|tea|coke'), '1513558161293-cdaf765ed2fd'],
  [w('dessert|sweet|ice ?cream|brownie|pudding|cake|firni'), '1587314168485-3236d6710814'],
];
// replaced on a new run: empty, the default burger, the name cards, and photos this button set before
const isStandIn = (image?: string) =>
  !image || RULES.some(([, id]) => image === url(id)) || image.includes('1568901346375');

export const AutoPhotos: React.FC = () => {
  const [msg, setMsg] = useState('');
  const run = () => {
    if (!window.confirm('Put stock food photos on dishes of ALL restaurants? Photos you uploaded yourself are kept.')) return;
    let dishes = 0;
    let none = 0;
    for (const r of getStoredRestaurants()) {
      let changed = false;
      const menu = (r.menu || []).map(d => {
        if (!isStandIn(d.image)) return d;
        const hit = RULES.find(([re]) => re.test(d.name)) || RULES.find(([re]) => re.test(d.category));
        if (!hit) none++;
        const image = hit ? url(hit[1]) : d.image;
        if (image === d.image) return d;
        changed = true;
        dishes++;
        return { ...d, image };
      });
      if (changed) updateRestaurant(r.id, { menu });
    }
    setMsg(`${dishes} dishes got a photo. ${none} did not match any kind.`);
  };

  // one folder that holds a folder per restaurant ID; each photo is named like its dish
  const connectAll = (files: File[]) => {
    const key = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
    const found = new Map<string, string>(); // "restaurantId/dish" -> file name
    for (const f of files) {
      const parts = ((f as any).webkitRelativePath || '').split('/');
      if (parts.length > 1) found.set(`${parts[parts.length - 2]}/${key(f.name.replace(/\.[^.]+$/, ''))}`, f.name);
    }
    let dishes = 0;
    let places = 0;
    for (const r of getStoredRestaurants()) {
      let changed = 0;
      const menu = (r.menu || []).map(d => {
        const name = found.get(`${r.id}/${key(d.name)}`);
        if (!name) return d;
        changed++;
        return { ...d, image: `https://usefoodio.com/photos/${r.id}/${encodeURIComponent(name)}` };
      });
      if (!changed) continue;
      updateRestaurant(r.id, { menu });
      dishes += changed;
      places++;
    }
    setMsg(dishes ? `${dishes} dishes in ${places} restaurants connected.` : 'Nothing matched. Folder names must be restaurant IDs, file names dish names.');
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-2 text-xs text-neutral-400">
      <h2 className="text-sm font-bold text-white">Food photos</h2>
      <p>Gives every dish a stock photo of its kind, by its name. These are sample pictures, not the restaurant’s own food.</p>
      <button type="button" onClick={run} className="px-4 py-2 rounded-xl bg-[#FF3B14] text-white font-bold">Add photos to all menus</button>
      <p className="pt-2">Your own photos are on the server? Choose the folder that holds the restaurant ID folders:</p>
      <input
        type="file"
        {...({ webkitdirectory: '' } as any)}
        onChange={e => {
          connectAll(Array.from(e.target.files || []));
          e.target.value = '';
        }}
      />
      {msg && <p className="text-white">{msg}</p>}
    </div>
  );
};
