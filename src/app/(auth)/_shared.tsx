import { Notice } from "@/components/ui/primitives";
import { isSupabaseConfigured } from "@/lib/env";

export function AuthHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="mb-10 space-y-4">
      <p className="eyebrow text-green">{eyebrow}</p>
      <h1 className="display-md text-charcoal">{title}</h1>
      {description && <p className="text-muted">{description}</p>}
      {!isSupabaseConfigured && (
        <Notice tone="warning" title="Setup required">
          Authentication is not configured. Add the Supabase environment variables (see README) to enable accounts.
        </Notice>
      )}
    </div>
  );
}
