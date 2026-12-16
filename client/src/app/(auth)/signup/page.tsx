import type { Metadata } from "next";
import Link from "next/link";

import { SignupForm } from "@/app/(auth)/signup/signup-form";
import { CustomerSignupForm } from "@/app/(auth)/signup/customer-signup-form";
import { CustomerGuestOnly } from "@/components/auth/customer-guest-only";
import { GuestOnly } from "@/components/auth/guest-only";
import { getHostRoute } from "@/lib/host-route";
import { tenantHref } from "@/lib/tenant-path";

export const metadata: Metadata = {
  title: "Create account",
};

export default async function SignupPage() {
  const route = await getHostRoute();
  const tenantSlug = route.kind === "tenant" ? route.tenantSlug : null;

  const content = (
    <>
      <h1 className="mt-4 text-2xl font-semibold">
        {tenantSlug ? "Create customer account" : "Create your store"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Enter your details to get started.
      </p>
      {tenantSlug ? (
        <CustomerSignupForm tenantSlug={tenantSlug} />
      ) : (
        <SignupForm />
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link className="font-medium text-primary underline underline-offset-4 hover:text-primary/80" href={tenantHref(tenantSlug, "/login")}>
          Log in
        </Link>
      </p>
    </>
  );

  return tenantSlug ? (
    <CustomerGuestOnly tenantSlug={tenantSlug}>{content}</CustomerGuestOnly>
  ) : (
    <GuestOnly>{content}</GuestOnly>
  );
}
