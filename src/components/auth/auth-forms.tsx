"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/primitives";
import type { ActionState } from "@/lib/types";

const err = (state: ActionState, key: string) => state?.fieldErrors?.[key]?.[0];

function FormMessage({ state }: { state: ActionState }) {
  if (!state?.message) return null;
  return <Notice tone={state.ok ? "green" : "danger"}>{state.message}</Notice>;
}

export function LoginForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      {linkError && !state && <Notice tone="danger">That link is invalid or has expired. Please try again.</Notice>}
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Input label="Email" name="email" type="email" autoComplete="email" required error={err(state, "email")} />
      <Input label="Password" name="password" type="password" autoComplete="current-password" required error={err(state, "password")} />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-semibold text-green underline-offset-4 hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Sign in
      </Button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, null);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Input label="Full name" name="fullName" autoComplete="name" required error={err(state, "fullName")} />
      <Input label="Email" name="email" type="email" autoComplete="email" required error={err(state, "email")} />
      <Input label="Phone number (WhatsApp)" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" required error={err(state, "phone")} />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 8 characters, with a letter and a number."
        error={err(state, "password")}
      />
      <Input label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required error={err(state, "confirmPassword")} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Create free account
      </Button>
      <p className="text-center text-xs text-muted">Being an Uppermate is free.</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      {!state?.ok && (
        <>
          <Input label="Email" name="email" type="email" autoComplete="email" required error={err(state, "email")} />
          <Button type="submit" size="lg" className="w-full" loading={pending}>
            Send reset link
          </Button>
        </>
      )}
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPasswordAction, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Input label="New password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters, with a letter and a number." error={err(state, "password")} />
      <Input label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" required error={err(state, "confirmPassword")} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Update password
      </Button>
    </form>
  );
}
