import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/auth-forms";
import { AuthHeading } from "../_shared";

export const metadata: Metadata = { title: "Be Uppermate" };

export default function RegisterPage() {
  return (
    <>
      <AuthHeading eyebrow="Be Uppermate" title="Create your free account" description="Keep your bookings, visits and rewards in one place." />
      <RegisterForm />
      <p className="mt-8 text-center text-sm text-muted">
        Already a member?{" "}
        <Link href="/login" className="font-semibold text-green underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
