import NextAuth from "next-auth";
import type { Adapter, AdapterUser } from "next-auth/adapters";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { authConfig } from "./auth.config";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

function toAdapterUser(user: {
  id: string;
  email: string;
  displayName: string;
  image: string | null;
  emailVerified: Date | null;
}): AdapterUser {
  return {
    id: user.id,
    email: user.email,
    name: user.displayName,
    image: user.image,
    emailVerified: user.emailVerified,
  };
}

// The stock Prisma adapter writes a `name` column, but our users table
// calls it `displayName`, so creating OAuth users is mapped by hand.
function createAdapter(): Adapter {
  const base = PrismaAdapter(prisma);
  return {
    ...base,
    async createUser(data) {
      const user = await prisma.user.create({
        data: {
          email: data.email.toLowerCase(),
          displayName: data.name?.trim() || data.email.split("@")[0],
          image: data.image ?? null,
          emailVerified: data.emailVerified ?? null,
        },
      });
      return toAdapterUser(user);
    },
    async updateUser({ id, name, image, emailVerified }) {
      const user = await prisma.user.update({
        where: { id },
        data: {
          ...(name ? { displayName: name } : {}),
          ...(image !== undefined ? { image } : {}),
          ...(emailVerified !== undefined ? { emailVerified } : {}),
        },
      });
      return toAdapterUser(user);
    },
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: createAdapter(),
  session: { strategy: "jwt" },
  providers: [
    // Re-define the providers to add the Node.js database logic.
    ...authConfig.providers.filter((p) => p.id !== "credentials"),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = String(credentials.email).trim().toLowerCase();
        const password = String(credentials.password);

        // Case-insensitive, because older accounts were stored with their original casing.
        const user = await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
        });
        if (!user || !user.password) {
          return null;
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
          return null;
        }

        return { id: user.id, email: user.email, name: user.displayName };
      },
    }),
  ],
});
