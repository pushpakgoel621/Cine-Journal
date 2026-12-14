"use client";

import BrandMark from "@/components/BrandMark";
import { useActionState, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { googleSignIn, login, signup, type AuthState } from "@/app/actions/auth";

const GOOGLE_PATHS = [
  { d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z", fill: "#4285F4" },
  { d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z", fill: "#34A853" },
  { d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z", fill: "#FBBC05" },
  { d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z", fill: "#EA4335" },
];

function FieldError({ errors, id }: { errors?: string[]; id: string }) {
  if (!errors?.length) return null;
  return (
    <ul className="field-error" id={id}>
      {errors.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

export default function AuthForm({
  mode,
  callbackUrl,
  initialError,
}: {
  mode: "login" | "signup";
  callbackUrl?: string;
  /** A problem carried back from an outside sign-in, such as Google. */
  initialError?: string;
}) {
  // Controlled, so a failed attempt doesn't wipe what was typed.
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const isSignup = mode === "signup";
  const [state, action, pending] = useActionState<AuthState, FormData>(isSignup ? signup : login, null);
  const errors = state?.fieldErrors ?? {};
  const formError = state ? state.error : initialError;

  return (
    <main id="main" className="auth-page">
      <div className="auth-card">
        <Link href="/" className="brand brand-center">
          <BrandMark />
          <span className="brand-name">
            Cine<span>Journal</span>
          </span>
        </Link>
        <h1 className="auth-title">{isSignup ? "Grab your ticket" : "Welcome back"}</h1>

        <form action={action} className="auth-form" noValidate>
          {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
          {formError && (
            <p className="form-alert" role="alert">
              {formError}
            </p>
          )}

          {isSignup && (
            <div className="form-field">
              <label htmlFor="displayName" className="form-label">
                Your name
              </label>
              <input
                id="displayName"
                name="displayName"
                type="text"
                className="form-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                autoComplete="name"
                aria-invalid={!!errors.displayName}
                aria-describedby={errors.displayName ? "displayName-error" : undefined}
              />
              <FieldError errors={errors.displayName} id="displayName-error" />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="email" className="form-label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
            <FieldError errors={errors.email} id="email-error" />
          </div>

          <div className="form-field">
            <label htmlFor="password" className="form-label">
              Password
            </label>
            <div className="password-field">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isSignup ? "new-password" : "current-password"}
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={!!errors.password}
                aria-describedby={isSignup ? "password-help" : errors.password ? "password-error" : undefined}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-controls="password"
                title={showPassword ? "Hide password" : "Show password"}
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} size={20} />
              </button>
            </div>
            {isSignup && !errors.password && (
              <p className="form-hint" id="password-help">
                At least 8 characters, with a letter and a number.
              </p>
            )}
            <FieldError errors={errors.password} id={isSignup ? "password-help" : "password-error"} />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
            {pending ? (isSignup ? "Creating your account…" : "Signing in…") : isSignup ? "Create account" : "Sign in"}
          </button>
        </form>

        <div className="form-divider">
          <span>or</span>
        </div>

        <form action={googleSignIn}>
          {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
          <button type="submit" className="btn btn-secondary btn-block" disabled={pending}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              {GOOGLE_PATHS.map((p) => (
                <path key={p.fill} d={p.d} fill={p.fill} />
              ))}
            </svg>
            Continue with Google
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? (
            <>
              Already keeping a diary? <Link href="/login">Sign in</Link>
            </>
          ) : (
            <>
              New here? <Link href="/signup">Create an account</Link>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
