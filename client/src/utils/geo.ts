/**
 * Utility to fetch user location information via IP.
 * Uses freeipapi.com (Free, no API key required for basic use).
 */

export interface GeoLocation {
    ipVersion: number;
    ipAddress: string;
    latitude: number;
    longitude: number;
    countryName: string;
    countryCode: string;
    timeZone: string;
    zipCode: string;
    cityName: string;
    regionName: string;
    continent: string;
    continentCode: string;
    currency: {
        code: string;
        name: string;
    };
    language: string;
    timeZones: string[];
    tlds: string[];
}

let cachedLocation: GeoLocation | null = null;

export async function getIPLocation(): Promise<GeoLocation | null> {
    if (cachedLocation) return cachedLocation;

    try {
        const response = await fetch('https://freeipapi.com/api/json');
        if (!response.ok) throw new Error('Failed to fetch geo location');
        
        cachedLocation = await response.json();
        return cachedLocation;
    } catch (error) {
        console.error('GeoLocation Error:', error);
        return null;
    }
}
