import { ArrowRight } from "lucide-react";
import { ImageSlot } from "@/components/brand/image-slot";
import { ButtonLink } from "@/components/ui/button";
import type { ServiceGroup } from "@/lib/services";
import { formatRupiah } from "@/lib/utils";

/** A service with its price(s). Haircut groups show Adult and Kids side by side. */
export function PricingCard({ group }: { group: ServiceGroup }) {
  const hasVariants = group.variants.length > 1 || group.variants[0]?.target_customer !== "all";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-md)] border border-beige bg-surface transition-shadow duration-500 hover:shadow-[var(--shadow-lift)]">
      {group.image_url && <ImageSlot src={group.image_url} label={group.name} className="aspect-[16/10]" sizes="(min-width: 1024px) 33vw, 100vw" />}
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <h3 className="font-serif text-[1.75rem] leading-tight text-charcoal">{group.name}</h3>
        {group.description && <p className="mt-2 text-sm leading-relaxed text-muted">{group.description}</p>}

        <dl className={hasVariants ? "mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-sm)] bg-beige" : "mt-6"}>
          {group.variants.map((v) => (
            <div key={v.id} className={hasVariants ? "bg-ivory px-4 py-3" : ""}>
              {v.target_customer !== "all" && (
                <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-muted">
                  {v.target_customer === "adult" ? "Adult" : "Kids"}
                </dt>
              )}
              <dd className="font-sans text-2xl font-semibold text-green">{formatRupiah(v.price)}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          {group.variants.map((v) => (
            <ButtonLink
              key={v.id}
              href={`/booking?service=${encodeURIComponent(v.id)}`}
              size="sm"
              variant={v.target_customer === "kids" ? "outline" : "primary"}
              className="flex-1"
            >
              {v.target_customer === "all" ? "Book this service" : `Book ${v.target_customer === "adult" ? "Adult" : "Kids"}`}
              {v.target_customer === "all" && <ArrowRight className="size-3.5" />}
            </ButtonLink>
          ))}
        </div>
      </div>
    </article>
  );
}
