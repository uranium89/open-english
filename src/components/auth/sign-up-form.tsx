"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";

import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeCallbackUrl } from "@/lib/safe-callback";
import { createAccount } from "@/server/auth/sign-up";
import {
  signUpFormSchema,
  type SignUpFormOutput,
  type SignUpFormValues,
} from "@/server/auth/validation";

const FALLBACK = "/dashboard";

export function SignUpForm({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setFocus,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues, unknown, SignUpFormOutput>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      name: "",
    },
  });

  async function onSubmit(values: SignUpFormOutput) {
    setFormError(null);

    try {
      const result = await createAccount({
        email: values.email,
        password: values.password,
        name: values.name,
      });

      if (!result.ok) {
        if (result.error === "email_taken") {
          setError("email", {
            message: "An account with this email already exists.",
          });
          return;
        }
        if (result.error === "rate_limited") {
          setFormError(
            `Too many attempts. Try again in ${result.retryAfterSeconds ?? 60} seconds.`,
          );
          return;
        }
        if (result.error === "invalid_input" && result.fieldErrors) {
          let firstField: keyof SignUpFormValues | undefined;
          for (const [field, message] of Object.entries(result.fieldErrors)) {
            setError(field as keyof SignUpFormValues, { message });
            firstField ??= field as keyof SignUpFormValues;
          }
          if (firstField) setFocus(firstField);
          return;
        }
        setFormError("Could not create account. Please try again.");
        return;
      }

      // Account created — sign in immediately (AC1).
      const login = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });

      if (!login || login.error) {
        router.push("/auth/sign-in?created=1");
        return;
      }

      router.push(safeCallbackUrl(callbackUrl, FALLBACK));
      router.refresh();
    } catch {
      setFormError("Could not create account. Please try again.");
    }
  }

  function onInvalid(fieldErrors: FieldErrors<SignUpFormValues>) {
    const first = Object.keys(fieldErrors)[0];
    if (first) setFocus(first as keyof SignUpFormValues);
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      className="space-y-5"
    >
      {formError ? (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {formError}
        </p>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="name">
          Name <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "name-error" : undefined}
          {...register("name")}
        />
        {errors.name ? (
          <p id="name-error" className="text-sm text-destructive">
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email ? (
          <p id="email-error" className="text-sm text-destructive">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? "password-error" : "password-hint"}
          {...register("password")}
        />
        <p id="password-hint" className="text-xs text-muted-foreground">
          At least 8 characters, up to 72 bytes.
        </p>
        {errors.password ? (
          <p id="password-error" className="text-sm text-destructive">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          aria-invalid={errors.confirmPassword ? true : undefined}
          aria-describedby={
            errors.confirmPassword ? "confirm-password-error" : undefined
          }
          {...register("confirmPassword")}
        />
        {errors.confirmPassword ? (
          <p id="confirm-password-error" className="text-sm text-destructive">
            {errors.confirmPassword.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Creating account…" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={`/auth/sign-in?callbackUrl=${encodeURIComponent(
            safeCallbackUrl(callbackUrl, FALLBACK),
          )}`}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
