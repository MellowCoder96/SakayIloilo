export const maxUserPins = 50;
export const maxPinTextLength = 50;
export const userPinsStorageKey = "sakay-iloilo:map-pins";

export const userPinTypes = [
  { id: "place", label: "Place" },
  { id: "favorite", label: "Favorite" },
  { id: "bookmark", label: "Bookmark" },
] as const;

export type UserPinType = (typeof userPinTypes)[number]["id"];

export type UserMapPin = {
  id: string;
  longitude: number;
  latitude: number;
  type: UserPinType;
  text: string;
};

export type PinCoordinates = Pick<UserMapPin, "longitude" | "latitude">;

export function isUserMapPin(value: unknown): value is UserMapPin {
  if (typeof value !== "object" || value === null) return false;
  const pin = value as Record<string, unknown>;
  return typeof pin.id === "string"
    && typeof pin.longitude === "number"
    && Number.isFinite(pin.longitude)
    && pin.longitude >= -180
    && pin.longitude <= 180
    && typeof pin.latitude === "number"
    && Number.isFinite(pin.latitude)
    && pin.latitude >= -90
    && pin.latitude <= 90
    && typeof pin.type === "string"
    && userPinTypes.some(({ id }) => id === pin.type)
    && typeof pin.text === "string"
    && pin.text.length <= maxPinTextLength;
}
