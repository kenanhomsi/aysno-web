export interface GeocodeResult {
  latitude: number;
  longitude: number;
  display_name: string;
}

/**
 * Geocode an address string to lat/lng using OpenStreetMap Nominatim (free, no API key).
 */
export async function geocodeAddress(
  address: string,
  city?: string,
  country?: string
): Promise<GeocodeResult | null> {
  if (!address || !address.trim()) {
    return null;
  }

  try {
    let query = address.trim();
    if (city) query += `, ${city}`;
    if (country) query += `, ${country}`;

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;

    const response = await fetch(url, {
      headers: { "User-Agent": "AsynoCRM/1.0" },
    });

    if (!response.ok) return null;

    const data = await response.json();
    if (!data || data.length === 0) return null;

    const result = data[0];
    return {
      latitude: parseFloat(result.lat),
      longitude: parseFloat(result.lon),
      display_name: result.display_name,
    };
  } catch {
    return null;
  }
}

/**
 * Reverse-geocode lat/lng to a human-readable address using Nominatim.
 */
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;

    const response = await fetch(url, {
      headers: { "User-Agent": "AsynoCRM/1.0" },
    });

    if (!response.ok) return null;

    const data = await response.json();
    return data?.display_name ?? null;
  } catch {
    return null;
  }
}
