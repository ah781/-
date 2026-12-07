export interface PickedLocation {
  lat: number;
  lng: number;
  label: string;
  city: string;
}

export interface SavedLocation {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  lat: number;
  lng: number;
  isDefault?: boolean;
}

export const LOCATION_PRESETS = ["المنزل", "العمل", "موقع آخر"] as const;

export const YEMEN_COUNTRY_CODE = "+967";

export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00967")) digits = digits.slice(5);
  else if (digits.startsWith("967")) digits = digits.slice(3);
  return `${YEMEN_COUNTRY_CODE}${digits}`;
}

export function localPhoneDigits(raw: string): string {
  return normalizePhone(raw).slice(YEMEN_COUNTRY_CODE.length);
}

export function isValidPhone(raw: string): boolean {
  return /^(?:\+967)?7\d{8}$/.test(raw.trim());
}

export interface NominatimAddress {
  house_number?: string;
  road?: string;
  suburb?: string;
  neighbourhood?: string;
  quarter?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  country?: string;
}

export interface NominatimFeature {
  lat?: string | number | null;
  lon?: string | number | null;
  display_name?: string;
  address?: NominatimAddress;
}

const JOINER = "، ";

export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    typeof lng === "number" &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180
  );
}

export function formatAddressParts(
  address: NominatimAddress | undefined,
  displayName?: string,
): { label: string; city: string } {
  if (address) {
    const city =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county ||
      "";
    const street = [address.house_number, address.road].filter(Boolean).join(" ");
    const district = address.suburb || address.neighbourhood || address.quarter || "";
    const region = address.state && address.state !== city ? address.state : "";
    const parts = [street, district, city, region, address.country]
      .filter(Boolean)
      .filter((part, index, all) => all.indexOf(part) === index);
    if (parts.length > 0) return { label: parts.join(JOINER), city };
  }

  if (displayName) {
    const parts = displayName
      .split(/[,،]/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      return {
        label: parts.slice(0, 4).join(JOINER),
        city: parts.length > 1 ? (parts[parts.length - 2] ?? "") : "",
      };
    }
  }

  return { label: "", city: "" };
}

export function toPickedLocation(
  feature: NominatimFeature | null | undefined,
): PickedLocation | null {
  if (!feature) return null;
  const lat = Number(feature.lat);
  const lng = Number(feature.lon);
  if (!isValidCoordinate(lat, lng)) return null;
  const { label, city } = formatAddressParts(feature.address, feature.display_name);
  return { lat, lng, label: label || (feature.display_name ?? ""), city };
}

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

const COORD_PAIR = "(-?\\d+(?:\\.\\d+)?)[,;\\s،+]+(-?\\d+(?:\\.\\d+)?)";

const LOCATION_PATTERNS: RegExp[] = [
  new RegExp(`[?&](?:q|ll|query|destination|daddr)=${COORD_PAIR}`, "i"),
  /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/i,
  new RegExp(`@${COORD_PAIR}`, "i"),
  new RegExp(`=${COORD_PAIR}`, "i"),
  new RegExp(`^${COORD_PAIR}$`),
];

export function parseLocationInput(raw: string): { lat: number; lng: number } | null {
  let text = raw.trim();
  if (!text) return null;
  try { text = decodeURIComponent(text); } catch { /* retain the original if encoding is invalid */ }
  for (const pattern of LOCATION_PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (isValidCoordinate(lat, lng)) return { lat, lng };
  }
  return null;
}

export function buildGoogleMapsEmbedUrl(lat: number, lng: number, zoom = 16): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&hl=ar&output=embed`;
}

export function buildGoogleMapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

async function fetchNominatim(url: string, signal?: AbortSignal): Promise<NominatimFeature[]> {
  try {
    const response = await fetch(
      url,
      signal
        ? { signal, headers: { Accept: "application/json" } }
        : { headers: { Accept: "application/json" } },
    );
    if (!response.ok) return [];
    const data: unknown = await response.json();
    if (Array.isArray(data)) return data as NominatimFeature[];
    if (data && typeof data === "object") return [data as NominatimFeature];
    return [];
  } catch {
    return [];
  }
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PickedLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const url = `${NOMINATIM_BASE}/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(trimmed)}`;
  const features = await fetchNominatim(url, signal);
  return features.map(toPickedLocation).filter((entry): entry is PickedLocation => entry !== null);
}

export async function reverseGeocode(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<{ label: string; city: string }> {
  if (!isValidCoordinate(lat, lng)) return { label: "", city: "" };
  const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lng}`;
  const features = await fetchNominatim(url, signal);
  const first = features[0];
  if (!first) return { label: "", city: "" };
  return formatAddressParts(first.address, first.display_name);
}
