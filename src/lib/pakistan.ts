import type { CourierName, WebsiteSetting } from '../types/marketplace';

export const PAKISTAN_PROVINCES = [
  'Punjab',
  'Sindh',
  'Islamabad Capital Territory',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Azad Jammu & Kashmir',
  'Gilgit-Baltistan',
] as const;

export interface PakistanCityOption {
  name: string;
  province: string;
  zone: 'metro' | 'major' | 'regional';
  defaultFeePkr: number;
  estimatedDays: string;
}

export const PAKISTAN_CITIES: PakistanCityOption[] = [
  { name: 'Karachi', province: 'Sindh', zone: 'metro', defaultFeePkr: 250, estimatedDays: '1-2 business days' },
  { name: 'Lahore', province: 'Punjab', zone: 'metro', defaultFeePkr: 250, estimatedDays: '1-2 business days' },
  { name: 'Islamabad', province: 'Islamabad Capital Territory', zone: 'metro', defaultFeePkr: 250, estimatedDays: '1-2 business days' },
  { name: 'Rawalpindi', province: 'Punjab', zone: 'metro', defaultFeePkr: 250, estimatedDays: '1-2 business days' },
  { name: 'Faisalabad', province: 'Punjab', zone: 'major', defaultFeePkr: 300, estimatedDays: '2-3 business days' },
  { name: 'Multan', province: 'Punjab', zone: 'major', defaultFeePkr: 300, estimatedDays: '2-3 business days' },
  { name: 'Gujranwala', province: 'Punjab', zone: 'major', defaultFeePkr: 300, estimatedDays: '2-3 business days' },
  { name: 'Sialkot', province: 'Punjab', zone: 'major', defaultFeePkr: 300, estimatedDays: '2-3 business days' },
  { name: 'Peshawar', province: 'Khyber Pakhtunkhwa', zone: 'major', defaultFeePkr: 350, estimatedDays: '2-4 business days' },
  { name: 'Hyderabad', province: 'Sindh', zone: 'major', defaultFeePkr: 320, estimatedDays: '2-3 business days' },
  { name: 'Quetta', province: 'Balochistan', zone: 'regional', defaultFeePkr: 450, estimatedDays: '3-5 business days' },
  { name: 'Bahawalpur', province: 'Punjab', zone: 'major', defaultFeePkr: 350, estimatedDays: '2-4 business days' },
  { name: 'Sargodha', province: 'Punjab', zone: 'major', defaultFeePkr: 350, estimatedDays: '2-4 business days' },
  { name: 'Sukkur', province: 'Sindh', zone: 'regional', defaultFeePkr: 380, estimatedDays: '3-4 business days' },
  { name: 'Abbottabad', province: 'Khyber Pakhtunkhwa', zone: 'regional', defaultFeePkr: 380, estimatedDays: '3-4 business days' },
  { name: 'Mardan', province: 'Khyber Pakhtunkhwa', zone: 'regional', defaultFeePkr: 380, estimatedDays: '3-4 business days' },
  { name: 'Sahiwal', province: 'Punjab', zone: 'major', defaultFeePkr: 350, estimatedDays: '2-3 business days' },
  { name: 'Gujrat', province: 'Punjab', zone: 'major', defaultFeePkr: 320, estimatedDays: '2-3 business days' },
  { name: 'Mirpur', province: 'Azad Jammu & Kashmir', zone: 'regional', defaultFeePkr: 420, estimatedDays: '3-5 business days' },
  { name: 'Muzaffarabad', province: 'Azad Jammu & Kashmir', zone: 'regional', defaultFeePkr: 450, estimatedDays: '3-5 business days' },
  { name: 'Gilgit', province: 'Gilgit-Baltistan', zone: 'regional', defaultFeePkr: 650, estimatedDays: '5-7 business days' },
  { name: 'Skardu', province: 'Gilgit-Baltistan', zone: 'regional', defaultFeePkr: 700, estimatedDays: '5-7 business days' },
  { name: 'Gwadar', province: 'Balochistan', zone: 'regional', defaultFeePkr: 650, estimatedDays: '5-7 business days' },
];

export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function calculateShippingFeePkr(
  city: string,
  subtotalPkr: number,
  totalWeightGrams: number,
  settings?: Partial<WebsiteSetting> | null
): { feePkr: number; isFreeShipping: boolean; estimatedDays: string } {
  const threshold = settings?.freeShippingThresholdPkr ?? 15000;
  const flatRate = settings?.flatShippingPkr ?? 300;
  const cityInfo = PAKISTAN_CITIES.find((c) => c.name.toLowerCase() === city.trim().toLowerCase());
  const estimatedDays = cityInfo?.estimatedDays ?? '2-4 business days';

  if (subtotalPkr >= threshold && totalWeightGrams < 10000) {
    return { feePkr: 0, isFreeShipping: true, estimatedDays };
  }

  const customCityFee = settings?.cityShippingRates?.[city];
  const baseCityFee = typeof customCityFee === 'number' ? customCityFee : (cityInfo?.defaultFeePkr ?? flatRate);

  // Heavy aesthetic equipment freight surcharge (>10kg)
  const extraKg = totalWeightGrams > 3000 ? Math.ceil((totalWeightGrams - 3000) / 1000) : 0;
  const weightSurcharge = totalWeightGrams >= 10000 ? Math.min(extraKg * 180, 12500) : extraKg * 60;

  return {
    feePkr: baseCityFee + weightSurcharge,
    isFreeShipping: false,
    estimatedDays,
  };
}

export function getCourierTrackingUrl(courier: CourierName | string | undefined, trackingNumber?: string): string | null {
  if (!trackingNumber) return null;
  const clean = encodeURIComponent(trackingNumber.trim());
  switch (courier) {
    case 'TCS':
      return `https://www.tcsexpress.com/track/${clean}`;
    case 'Leopards':
      return `https://www.leopardscourier.com/tracking?cn=${clean}`;
    case 'M&P':
      return `https://www.mulphilog.com/tracking/${clean}`;
    default:
      return null;
  }
}

export function isSafeUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.startsWith('0') ? `92${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
