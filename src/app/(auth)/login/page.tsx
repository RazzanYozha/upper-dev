import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/primitives";
import { AuthHeading } from "../_shared";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <>
      <AuthHeading eyebrow="Welcome back" title="Sign in to your account" />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <LoginLoader searchParams={props.searchParams} />
      </Suspense>
      <p className="mt-8 text-center text-sm text-muted">
        New to UPPER?{" "}
        <Link href="/register" className="font-semibold text-green underline-offset-4 hover:underline">
          Be Uppermate — it’s free
        </Link>
      </p>
    </>
  );
}

async function LoginLoader({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  return <LoginForm next={next} linkError={params.error === "link"} />;
}
