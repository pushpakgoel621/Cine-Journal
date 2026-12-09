"use server";

import { prisma } from "@/lib/db";
import { signIn, signOut } from "@/lib/auth";
import { SignupSchema, LoginSchema } from "@/lib/validations";
import { isUniqueViolation } from "@/lib/api";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";

export type AuthState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
} | null;

function safeCallbackUrl(value: FormDataEntryValue | null): string {
  // Only same-site paths, never "//evil.com" or absolute URLs.
  const url = typeof value === "string" ? value : "";
  return url.startsWith("/") && !url.startsWith("//") ? url : "/dashboard";
}

export async function signup(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const validated = SignupSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return { fieldErrors: z.flattenError(validated.error).fieldErrors };
  }

  const { displayName, email, password } = validated.data;

  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingUser) {
    return { error: "An account with this email already exists." };
  }

  try {
    await prisma.user.create({
      data: {
        email,
        password: await bcrypt.hash(password, 12),
        displayName,
        preferences: {},
      },
    });
  } catch (error) {
    // Two sign-ups with the same email at once: the unique index catches the second.
    if (isUniqueViolation(error)) {
      return { error: "An account with this email already exists." };
    }
    throw error;
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Your account was created, but signing in failed. Please sign in." };
    }
    throw error;
  }

  redirect("/dashboard");
}

export async function login(_prevState: AuthState, formData: FormData): Promise<AuthState> {
  const validated = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return { fieldErrors: z.flattenError(validated.error).fieldErrors };
  }

  try {
    await signIn("credentials", {
      email: validated.data.email,
      password: validated.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw error;
  }

  redirect(safeCallbackUrl(formData.get("callbackUrl")));
}

export async function googleSignIn(formData: FormData) {
  await signIn("google", { redirectTo: safeCallbackUrl(formData.get("callbackUrl")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
