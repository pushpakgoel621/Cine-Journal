import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ProfileSettingsForm from "@/components/profile/ProfileSettingsForm";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import SignOutButton from "@/components/nav/SignOutButton";
import StatsRow from "@/components/StatsRow";
import { getUserStats } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Profile",
  description: "Your CineJournal profile and settings.",
};

export default async function ProfilePage() {
  const session = await auth();
  const userId = session!.user!.id!;

  const [user, stats] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, displayName: true, username: true, email: true, image: true, coverImage: true },
    }),
    getUserStats(userId),
  ]);

  return (
    <div className="profile-page">
      <ProfileSettingsForm user={user} />

      <StatsRow stats={stats} />

      <section className="card" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading" className="card-title">
          Appearance
        </h2>
        <p className="card-text">Choose how CineJournal looks. It&apos;s saved to your account.</p>
        <ThemeSwitcher />
      </section>

      <section className="card" aria-labelledby="account-heading">
        <h2 id="account-heading" className="card-title">
          Account
        </h2>
        <p className="card-text">
          Signed in as {user.email}.
          {user.username && (
            <>
              {" "}
              Your public page is <Link href={`/u/${user.username}`}>/u/{user.username}</Link>.
            </>
          )}
        </p>
        <SignOutButton className="btn-secondary-outline" />
      </section>
    </div>
  );
}
