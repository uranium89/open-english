import { z } from "zod";

const MAX_PASSWORD_BYTES = 72;
const MIN_PASSWORD_CHARS = 8;
const MAX_EMAIL_CHARS = 254;

const encoder = new TextEncoder();

export function passwordByteLength(password: string): number {
  return encoder.encode(password).length;
}

/** Shared email rule: trim + lowercase, valid, bounded length. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(MAX_EMAIL_CHARS, "Email is too long")
  .email("Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_CHARS, "Password must be at least 8 characters")
  .superRefine((value, ctx) => {
    if (passwordByteLength(value) > MAX_PASSWORD_BYTES) {
      ctx.addIssue({
        code: "custom",
        message: "Password must be 72 bytes or fewer",
      });
    }
  });

export const nameSchema = z
  .string()
  .trim()
  .max(100, "Name is too long")
  // `.optional()` accepts `undefined` but rejects `null`, and an untouched
  // form field arrives as `null`. `.nullish()` accepts both; the transform
  // below then normalises "", null and undefined to one value: no name.
  .nullish()
  .transform((value) => (value ? value : null));

/** Body shared by client and server for sign-up (confirm handled client-side). */
export const signUpSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    name: nameSchema,
  })
  .refine((data) => data.password !== data.email, {
    path: ["password"],
    message: "Password must not be your email address",
  });

/** Client form adds the confirm-password field. */
export const signUpFormSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    name: nameSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  })
  .refine((data) => data.password !== data.email, {
    path: ["password"],
    message: "Password must not be your email address",
  });

export const signInSchema = z.object({
  email: emailSchema,
  // Do not enforce the sign-up minimum here: existing accounts must be able to
  // attempt a login and get the generic error.
  password: z.string().min(1, "Password is required").max(1024),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignUpFormValues = z.input<typeof signUpFormSchema>;
export type SignUpFormOutput = z.output<typeof signUpFormSchema>;
export type SignInInput = z.infer<typeof signInSchema>;

export type FieldErrors = Record<string, string>;

/** First message per field, portable across zod versions. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}
