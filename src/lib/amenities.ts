import {
  Baby,
  Bath,
  BedSingle,
  BookOpen,
  Building2,
  Car,
  Check,
  Compass,
  ConciergeBell,
  DoorOpen,
  Dumbbell,
  Flame,
  Landmark,
  Network,
  PawPrint,
  Presentation,
  Refrigerator,
  ShieldCheck,
  Shirt,
  Snowflake,
  Sparkles,
  Trees,
  Utensils,
  Waves,
  type LucideIcon,
} from 'lucide-react';

// Amenities arrive from the CRM as slugs ("Covered-parking", "Central-ac").
// This turns each one into a readable, translated label with an icon for the
// listing page. A slug we have not seen before still shows, with its hyphens
// removed and a tick for an icon.

const ICONS: Record<string, LucideIcon> = {
  coveredParking: Car,
  balcony: DoorOpen,
  centralAc: Snowflake,
  childrensPlayArea: Baby,
  builtInWardrobes: Shirt,
  childrensPool: Waves,
  lobbyInBuilding: Building2,
  sharedPool: Waves,
  security: ShieldCheck,
  sharedGym: Dumbbell,
  maidsRoom: BedSingle,
  concierge: ConciergeBell,
  sharedSpa: Sparkles,
  petsAllowed: PawPrint,
  walkInCloset: Shirt,
  viewOfWater: Waves,
  barbecueArea: Flame,
  privateGarden: Trees,
  viewOfLandmark: Landmark,
  privatePool: Waves,
  privateGym: Dumbbell,
  kitchenAppliances: Refrigerator,
  study: BookOpen,
  networked: Network,
  conferenceRoom: Presentation,
  privateJacuzzi: Bath,
  sharedJacuzzi: Bath,
  diningInBuilding: Utensils,
  vastuCompliant: Compass,
};

/* eslint-disable @typescript-eslint/no-explicit-any */
type Translator = { (key: any): string; has(key: any): boolean };
/* eslint-enable @typescript-eslint/no-explicit-any */

/** "Covered-parking" → "coveredParking", the key used for its label and icon. */
function amenityKey(amenity: string): string {
  return amenity
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+(.)?/g, (_, next: string | undefined) => (next ? next.toUpperCase() : ''));
}

export interface ListingAmenity {
  key: string;
  label: string;
  Icon: LucideIcon;
}

/**
 * Labels and icons for a listing's amenities, without duplicates.
 * @param t translator for the `pages.projectDetail.amenities` namespace
 */
export function describeAmenities(amenities: string[], t: Translator): ListingAmenity[] {
  const seen = new Set<string>();
  const result: ListingAmenity[] = [];
  for (const amenity of amenities) {
    const key = amenityKey(amenity);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const messageKey = `items.${key}`;
    result.push({
      key,
      label: t.has(messageKey) ? t(messageKey) : amenity.replace(/-/g, ' '),
      Icon: ICONS[key] ?? Check,
    });
  }
  return result;
}
