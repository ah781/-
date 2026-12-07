import { describe, expect, it } from "vitest";
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsLink,
  formatAddressParts,
  isValidCoordinate,
  isValidPhone,
  parseLocationInput,
  toPickedLocation,
} from "@/lib/location";

describe("delivery location rules", () => {
  it("builds an Arabic address label from reversed geocode parts", () => {
    const { label, city } = formatAddressParts({
      house_number: "12",
      road: "طريق الملك فهد",
      suburb: "حي العليا",
      city: "الرياض",
      country: "السعودية",
    });
    expect(label).toBe("12 طريق الملك فهد، حي العليا، الرياض، السعودية");
    expect(city).toBe("الرياض");
  });

  it("falls back to the display name when no address parts exist", () => {
    const { label, city } = formatAddressParts(undefined, "العليا، الرياض، السعودية");
    expect(label).toBe("العليا، الرياض، السعودية");
    expect(city).toBe("الرياض");
  });

  it("rejects coordinates outside the valid range", () => {
    expect(isValidCoordinate(24.7136, 46.6753)).toBe(true);
    expect(isValidCoordinate(95, 46.6753)).toBe(false);
    expect(isValidCoordinate(null, null)).toBe(false);
    expect(isValidCoordinate(Number.NaN, 46)).toBe(false);
  });

  it("drops a search result without usable coordinates", () => {
    expect(toPickedLocation({ lat: "abc", lon: "def", display_name: "غير محدد" })).toBeNull();
    const picked = toPickedLocation({
      lat: "24.7136",
      lon: "46.6753",
      display_name: "العليا، الرياض، السعودية",
    });
    expect(picked?.lat).toBe(24.7136);
    expect(picked?.city).toBe("الرياض");
  });

  it("reads coordinates out of a Google Maps link", () => {
    expect(parseLocationInput("https://www.google.com/maps/place/@24.7136,46.6753,13z")).toEqual({
      lat: 24.7136,
      lng: 46.6753,
    });
    expect(parseLocationInput("https://maps.google.com/?q=24.7136,46.6753")).toEqual({
      lat: 24.7136,
      lng: 46.6753,
    });
    expect(
      parseLocationInput("https://www.google.com/maps/search/?api=1&query=24.7136,46.6753"),
    ).toEqual({ lat: 24.7136, lng: 46.6753 });
    expect(parseLocationInput("24.7136، 46.6753")).toEqual({ lat: 24.7136, lng: 46.6753 });
    expect(parseLocationInput("https://www.google.com/maps/place/X/data=!3d14.5425!4d49.1242")).toEqual({ lat: 14.5425, lng: 49.1242 });
    expect(parseLocationInput("https://www.google.com/maps/search/?api=1&query=14.5425%2C49.1242")).toEqual({ lat: 14.5425, lng: 49.1242 });
    expect(parseLocationInput("91,49")).toBeNull();
    expect(parseLocationInput("https://maps.app.goo.gl/abc123")).toBeNull();
    expect(parseLocationInput("ليس رابط موقع")).toBeNull();
  });

  it("builds Google Maps preview and external links from a pin", () => {
    expect(buildGoogleMapsEmbedUrl(24.7136, 46.6753)).toBe(
      "https://maps.google.com/maps?q=24.7136,46.6753&z=16&hl=ar&output=embed",
    );
    expect(buildGoogleMapsLink(24.7136, 46.6753)).toBe(
      "https://www.google.com/maps/search/?api=1&query=24.7136,46.6753",
    );
  });

  it("validates delivery phone numbers", () => {
    expect(isValidPhone("0551234567")).toBe(false);
    expect(isValidPhone("+967771234567")).toBe(true);
    expect(isValidPhone("671234567")).toBe(false);
    expect(isValidPhone("71234567")).toBe(false);
    expect(isValidPhone("7123456789")).toBe(false);
    expect(isValidPhone("771234567")).toBe(true);
    expect(isValidPhone("")).toBe(false);
    expect(isValidPhone("12345")).toBe(false);
    expect(isValidPhone("abc1234567")).toBe(false);
  });
});
