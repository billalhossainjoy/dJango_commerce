"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { AuthTokens } from "@/app/app.service";
import { claimGuestCart } from "@/app/(site)/cart/use-cart";
import { Button } from "@/components/ui/button";
import { apiRequest, getApiErrorMessage } from "@/lib/api-client";
import { tenantHref } from "@/lib/tenant-path";
import { authSessionQueryKey, useAuthStore } from "@/stores/auth-store";
import {
  customerSessionQueryKey,
  useCustomerAuthStore,
} from "@/stores/customer-auth-store";

type Mode = "verify" | "forgot" | "reset";

type VerificationResult = {
  detail: string;
  access?: string;
  account_type?: "platform" | "customer";
  is_staff?: boolean;
  redirect_to?: string;
};

export function AccountEmailForm({
  mode,
  tenantSlug,
  uid,
  token,
}: {
  mode: Mode;
  tenantSlug: string | null;
  uid?: string;
  token?: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setOwnerAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const setCustomerAuthenticated = useCustomerAuthStore(
    (state) => state.setAuthenticated,
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [formError, setFormError] = useState("");
  const hasLink = Boolean(uid && token);
  const base = tenantSlug
    ? `/api/v1/tenants/${encodeURIComponent(tenantSlug)}/auth/`
    : "/api/v1/auth/";
  const mutation = useMutation({
    mutationFn: () => {
      const path =
        mode === "forgot"
          ? "password/reset/"
          : mode === "reset"
            ? "password/reset/confirm/"
            : "email/verify/";
      const body =
        mode === "reset"
          ? { uid, token, new_password: password }
          : mode === "verify"
            ? { uid, token }
            : { email };
      return apiRequest<VerificationResult>(`${base}${path}`, {
        method: "POST",
        body,
      });
    },
    onSuccess: (result) => {
      setPassword("");
      setConfirmation("");
      if (mode === "verify" && result.access && result.redirect_to) {
        if (tenantSlug) {
          queryClient.setQueryData(customerSessionQueryKey(tenantSlug), {
            access: result.access,
          });
          setCustomerAuthenticated(tenantSlug, result.access);
          claimGuestCart(queryClient, tenantSlug, result.access);
        } else {
          queryClient.setQueryData<AuthTokens>(authSessionQueryKey, {
            access: result.access,
            is_staff: result.is_staff,
          });
          setOwnerAuthenticated(result.access);
        }
        router.replace(tenantHref(tenantSlug, result.redirect_to));
        return;
      }
      if (hasLink) {
        window.history.replaceState(null, "", window.location.pathname);
      }
    },
  });
  const completed = mutation.isSuccess;
  const title =
    mode === "forgot"
      ? "Forgot your password?"
      : mode === "reset"
        ? "Choose a new password"
        : hasLink
          ? "Verify your email"
          : "Check your email";
  const description =
    mode === "forgot"
      ? "Enter your account email and we’ll send you a link to reset your password."
      : mode === "reset"
        ? "Use a strong password that you don’t use for other accounts."
        : hasLink
          ? "Confirm your email address to sign in and continue to your account."
          : "A verification email was sent automatically when you signed up. Open that link to sign in and continue.";
  const invalidReset = mode === "reset" && !hasLink;
  return (
    <div>
      <h1 className="mt-4 text-2xl font-semibold">
        {completed
          ? mode === "reset"
            ? "Password updated"
            : mode === "verify" && hasLink
              ? "Email verified"
              : "Check your inbox"
          : title}
      </h1>
      {completed ? (
        <p
          className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-800"
          role="status"
        >
          {mutation.data.detail}
        </p>
      ) : invalidReset ? (
        <p className="mt-4 text-sm text-destructive" role="alert">
          This reset link is incomplete. Request a new one below.
        </p>
      ) : mode === "verify" && !hasLink ? (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
          <form
            className="mt-6 space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              setFormError("");
              if (mode === "reset" && password !== confirmation) {
                setFormError("Passwords do not match.");
                return;
              }
              mutation.mutate();
            }}
          >
            {mode === "forgot" ? (
              <div>
                <label htmlFor="recovery-email" className="text-sm font-medium">
                  Email address
                </label>
                <input
                  id="recovery-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 block h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                />
              </div>
            ) : null}
            {mode === "reset" ? (
              <>
                <div>
                  <label
                    htmlFor="reset-password"
                    className="text-sm font-medium"
                  >
                    New password
                  </label>
                  <input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="mt-2 block h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirm-reset-password"
                    className="text-sm font-medium"
                  >
                    Confirm new password
                  </label>
                  <input
                    id="confirm-reset-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    className="mt-2 block h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                  />
                </div>
              </>
            ) : null}
            {formError || mutation.isError ? (
              <p className="text-sm text-destructive" role="alert">
                {formError ||
                  getApiErrorMessage(
                    mutation.error,
                    "Unable to complete this request. Please try again.",
                  )}
              </p>
            ) : null}
            <Button
              type="submit"
              className="h-10 w-full"
              disabled={mutation.isPending}
            >
              {mutation.isPending
                ? "Please wait…"
                : mode === "forgot"
                  ? "Send reset link"
                  : mode === "reset"
                    ? "Reset password"
                    : "Verify email address"}
            </Button>
          </form>
        </>
      )}
      <div className="mt-6 space-y-3 text-center text-sm">
        {/* A full navigation clears any in-memory session after a password reset. */}
        <a
          href={tenantHref(tenantSlug, "/login")}
          className="block font-medium text-primary underline underline-offset-4"
        >
          Back to sign in
        </a>
        {mode === "reset" ? (
          <Link
            href={tenantHref(tenantSlug, "/forgot-password")}
            className="block text-muted-foreground underline underline-offset-4"
          >
            Request a new reset link
          </Link>
        ) : null}
      </div>
    </div>
  );
}
