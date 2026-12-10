import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[]; error?: string | string[] }>;
}) {
  const { callbackUrl, error } = await searchParams;
  // Auth.js sends failed Google sign-ins back here with ?error=…
  const initialError = !error
    ? undefined
    : error === "OAuthAccountNotLinked"
      ? "That email already has an account. Sign in with your password instead."
      : "Sign-in didn't go through. Please try again.";
  const url = typeof callbackUrl === "string" && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
    ? callbackUrl
    : undefined;
  return <AuthForm mode="login" callbackUrl={url} initialError={initialError} />;
}
