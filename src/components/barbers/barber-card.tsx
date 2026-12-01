import Image from "next/image";
import type { Barber } from "@/lib/types";
import { initials } from "@/lib/utils";

export function BarberCard({ barber }: { barber: Barber }) {
  return (
    <article className="group">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-md)] bg-beige">
        {barber.photo_url ? (
          <Image
            src={barber.photo_url}
            alt={barber.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-editorial)] group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-green text-ivory" aria-hidden>
            <span className="font-serif text-6xl">{initials(barber.name)}</span>
          </div>
        )}
      </div>
      <div className="mt-5 space-y-1.5">
        <h3 className="font-serif text-2xl text-charcoal">{barber.name}</h3>
        {barber.specialization && <p className="eyebrow text-green">{barber.specialization}</p>}
        {barber.bio && <p className="line-clamp-3 text-sm leading-relaxed text-muted">{barber.bio}</p>}
      </div>
    </article>
  );
}
