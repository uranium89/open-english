# S-002 UI Spec — Auth (sign up, log in, log out)

Follows ai-team/DESIGN.md tokens. All screens use AppShell, Card, Form (react-hook-form + zod), Input, Button, Toast.

## Sign up (/signup)
- Fields: email, password, confirm password. Submit "Create account".
- States: idle, submitting (button disabled + spinner), success (redirect /), error (field-level + toast).
- Errors: invalid email, weak password (<8 chars), passwords mismatch, email already registered (generic: "Could not create account"), network.
- Link to /login.

## Log in (/login)
- Fields: email, password. Submit "Log in". "Forgot password?" link (out of scope; disabled/hidden).
- States: idle, submitting, success (redirect), error (invalid credentials generic: "Invalid email or password"), rate-limited (429 toast).
- Link to /signup.

## Log out
- Button in header nav (desktop + mobile Sheet): "Log out". Confirms via toast "Signed out". Redirects to /.

## Responsive
- Mobile-first: single column card centered, max-w-md.
- Desktop: same card, optional side illustration (deferred).

## Accessibility
- Labels associated, required indicators, error messages with aria-describedby, focus on first error.
- Password visibility toggle with aria-pressed.
- Form submission via Enter; no auto-focus traps.
- Contrast AA; touch targets ≥44px.