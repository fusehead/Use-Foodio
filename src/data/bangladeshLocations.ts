/**
 * Nationwide coverage: 8 divisions and all 64 districts of Bangladesh.
 * A "location" in the app is a district name (or ALL_BANGLADESH for no filter).
 */
export interface BdDistrict {
  name: string;
  bn: string;
}
export interface BdDivision {
  id: string;
  name: string;
  bn: string;
  districts: BdDistrict[];
}

export const ALL_BANGLADESH = 'All Bangladesh';

const d = (name: string, bn: string): BdDistrict => ({ name, bn });

export const BD_DIVISIONS: BdDivision[] = [
  {
    id: 'dhaka', name: 'Dhaka', bn: 'ঢাকা',
    districts: [
      d('Dhaka', 'ঢাকা'), d('Faridpur', 'ফরিদপুর'), d('Gazipur', 'গাজীপুর'), d('Gopalganj', 'গোপালগঞ্জ'),
      d('Kishoreganj', 'কিশোরগঞ্জ'), d('Madaripur', 'মাদারীপুর'), d('Manikganj', 'মানিকগঞ্জ'),
      d('Munshiganj', 'মুন্সীগঞ্জ'), d('Narayanganj', 'নারায়ণগঞ্জ'), d('Narsingdi', 'নরসিংদী'),
      d('Rajbari', 'রাজবাড়ী'), d('Shariatpur', 'শরীয়তপুর'), d('Tangail', 'টাঙ্গাইল'),
    ],
  },
  {
    id: 'chattogram', name: 'Chattogram', bn: 'চট্টগ্রাম',
    districts: [
      d('Bandarban', 'বান্দরবান'), d('Brahmanbaria', 'ব্রাহ্মণবাড়িয়া'), d('Chandpur', 'চাঁদপুর'),
      d('Chattogram', 'চট্টগ্রাম'), d('Cumilla', 'কুমিল্লা'), d("Cox's Bazar", 'কক্সবাজার'), d('Feni', 'ফেনী'),
      d('Khagrachhari', 'খাগড়াছড়ি'), d('Lakshmipur', 'লক্ষ্মীপুর'), d('Noakhali', 'নোয়াখালী'),
      d('Rangamati', 'রাঙ্গামাটি'),
    ],
  },
  {
    id: 'rajshahi', name: 'Rajshahi', bn: 'রাজশাহী',
    districts: [
      d('Bogura', 'বগুড়া'), d('Joypurhat', 'জয়পুরহাট'), d('Naogaon', 'নওগাঁ'), d('Natore', 'নাটোর'),
      d('Chapainawabganj', 'চাঁপাইনবাবগঞ্জ'), d('Pabna', 'পাবনা'), d('Rajshahi', 'রাজশাহী'), d('Sirajganj', 'সিরাজগঞ্জ'),
    ],
  },
  {
    id: 'khulna', name: 'Khulna', bn: 'খুলনা',
    districts: [
      d('Bagerhat', 'বাগেরহাট'), d('Chuadanga', 'চুয়াডাঙ্গা'), d('Jashore', 'যশোর'), d('Jhenaidah', 'ঝিনাইদহ'),
      d('Khulna', 'খুলনা'), d('Kushtia', 'কুষ্টিয়া'), d('Magura', 'মাগুরা'), d('Meherpur', 'মেহেরপুর'),
      d('Narail', 'নড়াইল'), d('Satkhira', 'সাতক্ষীরা'),
    ],
  },
  {
    id: 'barishal', name: 'Barishal', bn: 'বরিশাল',
    districts: [
      d('Barguna', 'বরগুনা'), d('Barishal', 'বরিশাল'), d('Bhola', 'ভোলা'), d('Jhalokati', 'ঝালকাঠি'),
      d('Patuakhali', 'পটুয়াখালী'), d('Pirojpur', 'পিরোজপুর'),
    ],
  },
  {
    id: 'sylhet', name: 'Sylhet', bn: 'সিলেট',
    districts: [d('Habiganj', 'হবিগঞ্জ'), d('Moulvibazar', 'মৌলভীবাজার'), d('Sunamganj', 'সুনামগঞ্জ'), d('Sylhet', 'সিলেট')],
  },
  {
    id: 'rangpur', name: 'Rangpur', bn: 'রংপুর',
    districts: [
      d('Dinajpur', 'দিনাজপুর'), d('Gaibandha', 'গাইবান্ধা'), d('Kurigram', 'কুড়িগ্রাম'), d('Lalmonirhat', 'লালমনিরহাট'),
      d('Nilphamari', 'নীলফামারী'), d('Panchagarh', 'পঞ্চগড়'), d('Rangpur', 'রংপুর'), d('Thakurgaon', 'ঠাকুরগাঁও'),
    ],
  },
  {
    id: 'mymensingh', name: 'Mymensingh', bn: 'ময়মনসিংহ',
    districts: [d('Jamalpur', 'জামালপুর'), d('Mymensingh', 'ময়মনসিংহ'), d('Netrokona', 'নেত্রকোণা'), d('Sherpur', 'শেরপুর')],
  },
];

export const BD_DISTRICTS: string[] = BD_DIVISIONS.flatMap(div => div.districts.map(x => x.name));

/** Sub-areas used by earlier versions (Narsingdi) still count as that district. */
const LEGACY_SUBAREAS: Record<string, string> = {
  'narsingdi sadar': 'Narsingdi', velanagar: 'Narsingdi', satirpara: 'Narsingdi', basail: 'Narsingdi',
  'c&b road': 'Narsingdi', 'station road': 'Narsingdi', bilasdi: 'Narsingdi', brahmondi: 'Narsingdi',
  madhabdi: 'Narsingdi', palash: 'Narsingdi', shibpur: 'Narsingdi', raipura: 'Narsingdi',
  monohardi: 'Narsingdi', belabo: 'Narsingdi',
};

/** Normalise any location / area string to its district (or return it unchanged). */
export function districtOf(location: string | undefined | null): string {
  const raw = (location || '').trim();
  if (!raw) return '';
  const key = raw.toLowerCase();
  const hit = BD_DISTRICTS.find(x => x.toLowerCase() === key);
  if (hit) return hit;
  if (LEGACY_SUBAREAS[key]) return LEGACY_SUBAREAS[key];
  // "Gulshan, Dhaka" -> Dhaka
  const parts = raw.split(',').map(p => p.trim().toLowerCase());
  for (let i = parts.length - 1; i >= 0; i--) {
    const h = BD_DISTRICTS.find(x => x.toLowerCase() === parts[i]);
    if (h) return h;
  }
  return raw;
}

export function isAllLocations(location: string | undefined | null): boolean {
  const l = (location || '').trim().toLowerCase();
  return !l || l === 'all' || l === 'all locations' || l === ALL_BANGLADESH.toLowerCase();
}

export const DHAKA_CENTER = {
  lat: 23.8103,
  lng: 90.4125,
  address: 'Dhaka, Bangladesh',
  district: 'Dhaka',
};

/** Approximate district HQ coordinates (used for map pins / distance estimates). */
export const DISTRICT_COORDS: Record<string, { lat: number; lng: number }> = {
  Dhaka: { lat: 23.8103, lng: 90.4125 }, Faridpur: { lat: 23.607, lng: 89.8429 }, Gazipur: { lat: 24.0022, lng: 90.4264 },
  Gopalganj: { lat: 23.005, lng: 89.8266 }, Kishoreganj: { lat: 24.4449, lng: 90.7766 }, Madaripur: { lat: 23.1641, lng: 90.1896 },
  Manikganj: { lat: 23.8617, lng: 90.0003 }, Munshiganj: { lat: 23.5422, lng: 90.5305 }, Narayanganj: { lat: 23.6238, lng: 90.5 },
  Narsingdi: { lat: 23.9193, lng: 90.7176 }, Rajbari: { lat: 23.7574, lng: 89.6444 }, Shariatpur: { lat: 23.2423, lng: 90.4348 },
  Tangail: { lat: 24.2513, lng: 89.9167 },
  Bandarban: { lat: 22.1953, lng: 92.2184 }, Brahmanbaria: { lat: 23.9571, lng: 91.1115 }, Chandpur: { lat: 23.2333, lng: 90.6713 },
  Chattogram: { lat: 22.3569, lng: 91.7832 }, Cumilla: { lat: 23.4607, lng: 91.1809 }, "Cox's Bazar": { lat: 21.4272, lng: 92.0058 },
  Feni: { lat: 23.0159, lng: 91.3976 }, Khagrachhari: { lat: 23.1193, lng: 91.9847 }, Lakshmipur: { lat: 22.9447, lng: 90.8282 },
  Noakhali: { lat: 22.8696, lng: 91.0995 }, Rangamati: { lat: 22.7324, lng: 92.2985 },
  Bogura: { lat: 24.8465, lng: 89.3773 }, Joypurhat: { lat: 25.0947, lng: 89.0945 }, Naogaon: { lat: 24.7936, lng: 88.9318 },
  Natore: { lat: 24.4206, lng: 89.0 }, Chapainawabganj: { lat: 24.5965, lng: 88.2775 }, Pabna: { lat: 24.0064, lng: 89.2372 },
  Rajshahi: { lat: 24.3745, lng: 88.6042 }, Sirajganj: { lat: 24.4534, lng: 89.7007 },
  Bagerhat: { lat: 22.6602, lng: 89.7856 }, Chuadanga: { lat: 23.6401, lng: 88.8418 }, Jashore: { lat: 23.1667, lng: 89.2081 },
  Jhenaidah: { lat: 23.5448, lng: 89.1539 }, Khulna: { lat: 22.8456, lng: 89.5403 }, Kushtia: { lat: 23.9013, lng: 89.1205 },
  Magura: { lat: 23.4855, lng: 89.4199 }, Meherpur: { lat: 23.7622, lng: 88.6318 }, Narail: { lat: 23.1725, lng: 89.5126 },
  Satkhira: { lat: 22.7185, lng: 89.0705 },
  Barguna: { lat: 22.1591, lng: 90.1256 }, Barishal: { lat: 22.701, lng: 90.3535 }, Bhola: { lat: 22.6859, lng: 90.6482 },
  Jhalokati: { lat: 22.6406, lng: 90.1987 }, Patuakhali: { lat: 22.3596, lng: 90.3299 }, Pirojpur: { lat: 22.5841, lng: 89.972 },
  Habiganj: { lat: 24.3745, lng: 91.4156 }, Moulvibazar: { lat: 24.4829, lng: 91.7774 }, Sunamganj: { lat: 25.0658, lng: 91.395 },
  Sylhet: { lat: 24.8949, lng: 91.8687 },
  Dinajpur: { lat: 25.6217, lng: 88.6354 }, Gaibandha: { lat: 25.3288, lng: 89.543 }, Kurigram: { lat: 25.8054, lng: 89.6361 },
  Lalmonirhat: { lat: 25.9923, lng: 89.2847 }, Nilphamari: { lat: 25.9318, lng: 88.856 }, Panchagarh: { lat: 26.3411, lng: 88.5541 },
  Rangpur: { lat: 25.7439, lng: 89.2752 }, Thakurgaon: { lat: 26.0337, lng: 88.4616 },
  Jamalpur: { lat: 24.9375, lng: 89.9372 }, Mymensingh: { lat: 24.7471, lng: 90.4203 }, Netrokona: { lat: 24.887, lng: 90.728 },
  Sherpur: { lat: 25.0189, lng: 90.0175 },
};

export function coordsForDistrict(location: string | undefined | null): { lat: number; lng: number } {
  return DISTRICT_COORDS[districtOf(location)] || DHAKA_CENTER;
}

/**
 * Launch cities: the only districts Foodio serves right now.
 * To open a new city later, add a row here (district must match a name in BD_DIVISIONS).
 * Set isActive:false to switch a city off (hidden from every picker) without deleting it.
 * Note: the app spells Chittagong as "Chattogram".
 */
export interface LaunchCity {
  district: string;
  bn: string;
  isActive: boolean;
  /** Default delivery radius (km) around the city centre / restaurant. */
  serviceRadiusKm: number;
}

export const LAUNCH_CITIES: LaunchCity[] = [
  { district: 'Narsingdi', bn: 'নরসিংদী', isActive: true, serviceRadiusKm: 8 },
  { district: 'Chattogram', bn: 'চট্টগ্রাম', isActive: true, serviceRadiusKm: 12 },
  { district: "Cox's Bazar", bn: 'কক্সবাজার', isActive: true, serviceRadiusKm: 10 },
  { district: 'Sylhet', bn: 'সিলেট', isActive: true, serviceRadiusKm: 10 },
];

export const LAUNCH_DISTRICTS: string[] = LAUNCH_CITIES.filter(c => c.isActive).map(c => c.district);

/** Divisions trimmed to the launch districts only (used by every location picker). */
export const LAUNCH_DIVISIONS: BdDivision[] = BD_DIVISIONS.map(div => ({
  ...div,
  districts: div.districts.filter(x => LAUNCH_DISTRICTS.includes(x.name)),
})).filter(div => div.districts.length > 0);

export function isLaunchDistrict(location: string | undefined | null): boolean {
  return LAUNCH_DISTRICTS.includes(districtOf(location));
}

export function launchCityOf(location: string | undefined | null): LaunchCity | undefined {
  const dist = districtOf(location);
  return LAUNCH_CITIES.find(c => c.isActive && c.district === dist);
}
