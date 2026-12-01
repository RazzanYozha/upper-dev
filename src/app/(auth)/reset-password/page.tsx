import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { AuthHeading } from "../_shared";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading eyebrow="Account recovery" title="Set a new password" />
      <ResetPasswordForm />
    </>
  );
}
