import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";

export function PageContainer({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("container-page", className)}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  as: Tag = "h2",
  tone = "dark",
  className,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2" | "h3";
  tone?: "dark" | "light";
  className?: string;
  action?: ReactNode;
}) {
  return (
    <Reveal
      className={cn(
        "flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
        align === "center" && "items-center text-center md:flex-col md:items-center",
        className,
      )}
    >
      <div className={cn("max-w-3xl space-y-5", align === "center" && "mx-auto")}>
        {eyebrow && (
          <p className={cn("eyebrow flex items-center gap-3", tone === "light" ? "text-ivory/70" : "text-green", align === "center" && "justify-center")}>
            <span className={cn("h-px w-8", tone === "light" ? "bg-ivory/50" : "bg-green/60")} aria-hidden />
            {eyebrow}
          </p>
        )}
        <Tag className={cn(Tag === "h1" ? "display-lg" : "display-md", tone === "light" ? "text-ivory" : "text-charcoal")}>{title}</Tag>
        {description && (
          <div className={cn("lede max-w-2xl", tone === "light" && "text-ivory/75", align === "center" && "mx-auto")}>{description}</div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}

/** Page header used by inner public pages. */
export function PageHero({ eyebrow, title, description, children }: { eyebrow: string; title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <section className="border-b border-beige pb-16 pt-32 md:pb-24 md:pt-44">
      <PageContainer>
        <SectionHeading as="h1" eyebrow={eyebrow} title={title} description={description} />
        {children}
      </PageContainer>
    </section>
  );
}
