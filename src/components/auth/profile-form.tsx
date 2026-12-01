"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/app/account/profile/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/primitives";

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, null);
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.message && <Notice tone={state.ok ? "green" : "danger"}>{state.message}</Notice>}
      <Input label="Full name" name="fullName" defaultValue={fullName} autoComplete="name" required error={err("fullName")} />
      <Input label="WhatsApp number" name="phone" type="tel" defaultValue={phone} autoComplete="tel" required error={err("phone")} />
      <Input label="Email" value={email} readOnly disabled hint="Your sign-in email can’t be changed here." />
      <Button type="submit" loading={pending}>
        Save changes
      </Button>
    </form>
  );
}
