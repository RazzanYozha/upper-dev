import type { Hairstyle, Service } from "@/lib/types";

/**
 * Used ONLY when Supabase environment variables are absent (e.g. a fresh clone),
 * so the public site can be previewed. It mirrors
 * supabase/migrations/20261130000005_seed_initial_data.sql exactly — the database
 * remains the source of truth once configured, and these values are never used then.
 */
const ts = "2026-11-30T00:00:00.000Z";

function svc(
  i: number,
  name: string,
  category: Service["category"],
  target: Service["target_customer"],
  price: number,
  description: string,
): Service {
  return {
    id: `fallback-service-${i}`,
    name,
    category,
    target_customer: target,
    price,
    description,
    duration_minutes: null,
    image_url: null,
    is_active: true,
    is_description_confirmed: false,
    sort_order: i * 10,
    created_at: ts,
    updated_at: ts,
  };
}

export const FALLBACK_SERVICES: Service[] = [
  svc(1, "Basic Cut", "haircut", "adult", 50000, "A clean, well-shaped haircut."),
  svc(2, "Basic Cut", "haircut", "kids", 40000, "A clean, well-shaped haircut for kids."),
  svc(3, "Premium Cut", "haircut", "adult", 65000, "A haircut with additional attention to detail."),
  svc(4, "Premium Cut", "haircut", "kids", 50000, "A haircut with additional attention to detail, for kids."),
  svc(5, "Executive Cut", "haircut", "adult", 80000, "Our most comprehensive haircut service."),
  svc(6, "Executive Cut", "haircut", "kids", 60000, "Our most comprehensive haircut service, for kids."),
  svc(7, "Beard Grooming", "grooming", "all", 20000, "Beard shaping and grooming."),
  svc(8, "Add-on Grooming", "grooming", "all", 10000, "An additional grooming service added to your visit."),
  svc(9, "Hair Coloring", "coloring", "all", 350000, "Full hair colouring service."),
  svc(10, "Highlight", "coloring", "all", 250000, "Highlighting service."),
  svc(11, "Basic Coloring", "coloring", "all", 100000, "An entry-level colouring service."),
  svc(12, "Perming", "texture", "all", 200000, "A perm to add texture and movement."),
  svc(13, "DownPerm", "texture", "all", 100000, "A DownPerm to keep the sides close and controlled."),
];

function hs(
  i: number,
  name: string,
  description: string,
  face_shapes: string[],
  hair_types: string[],
  service_category: Hairstyle["service_category"],
): Hairstyle {
  return { id: `fallback-hairstyle-${i}`, name, description, face_shapes, hair_types, service_category, image_url: null, is_active: true, sort_order: i * 10 };
}

export const FALLBACK_HAIRSTYLES: Hairstyle[] = [
  hs(1, "Textured Crop", "Short, choppy texture on top with a clean taper. Low maintenance with a modern edge.", ["oval", "round", "square", "heart"], ["straight", "wavy", "thick"], "haircut"),
  hs(2, "Classic Side Part", "A timeless, structured part that brings order and polish to an everyday look.", ["oval", "square", "oblong"], ["straight", "wavy"], "haircut"),
  hs(3, "Modern Quiff", "Volume swept up and back from the forehead to add height and presence.", ["round", "square", "heart"], ["straight", "wavy", "thick"], "haircut"),
  hs(4, "Soft Fringe", "Forward-styled length that softens the forehead and balances longer faces.", ["oblong", "heart", "oval"], ["straight", "wavy", "fine"], "haircut"),
  hs(5, "Natural Perm Waves", "Relaxed, defined movement for fuller-looking hair with an effortless finish.", ["oval", "oblong", "square"], ["straight", "fine", "thick"], "texture"),
  hs(6, "Sculpted Full Beard", "A full beard shaped to sharpen the jawline and frame the face.", ["round", "oval", "heart"], ["thick", "wavy", "straight"], "grooming"),
];
