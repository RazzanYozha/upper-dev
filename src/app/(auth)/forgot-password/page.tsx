import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { AuthHeading } from "../_shared";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading eyebrow="Account recovery" title="Forgot your password?" description="Enter your email and we’ll send you a link to set a new password." />
      <ForgotPasswordForm />
      <p className="mt-8 text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-green underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
