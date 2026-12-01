import type { Service, ServiceCategory } from "@/lib/types";
import { SERVICE_CATEGORIES } from "@/lib/types";

/** A service as displayed: haircut Adult/Kids rows with the same name are grouped. */
export interface ServiceGroup {
  key: string;
  name: string;
  category: ServiceCategory;
  description: string | null;
  image_url: string | null;
  variants: Service[]; // ordered adult → kids → all
}

const targetOrder = { adult: 0, kids: 1, all: 2 } as const;

export function groupServices(services: Service[]): Record<ServiceCategory, ServiceGroup[]> {
  const result = Object.fromEntries(SERVICE_CATEGORIES.map((c) => [c, [] as ServiceGroup[]])) as Record<
    ServiceCategory,
    ServiceGroup[]
  >;

  const sorted = [...services].sort((a, b) => a.sort_order - b.sort_order);
  for (const service of sorted) {
    const list = result[service.category];
    const key = `${service.category}:${service.name.toLowerCase()}`;
    let group = list.find((g) => g.key === key);
    if (!group) {
      group = {
        key,
        name: service.name,
        category: service.category,
        // Prefer the adult/all description for the group headline.
        description: service.description,
        image_url: service.image_url,
        variants: [],
      };
      list.push(group);
    }
    if (service.target_customer !== "kids" && service.description) group.description = service.description;
    if (!group.image_url && service.image_url) group.image_url = service.image_url;
    group.variants.push(service);
    group.variants.sort((a, b) => targetOrder[a.target_customer] - targetOrder[b.target_customer]);
  }
  return result;
}

export function startingPrice(services: Service[]): number | null {
  if (services.length === 0) return null;
  return Math.min(...services.map((s) => s.price));
}

export function serviceLabel(service: Pick<Service, "name" | "target_customer">): string {
  return service.target_customer === "all" ? service.name : `${service.name} · ${service.target_customer === "adult" ? "Adult" : "Kids"}`;
}
