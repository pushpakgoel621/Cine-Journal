import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ProfileSettingsForm from "@/components/profile/ProfileSettingsForm";
import ThemePicker from "@/components/profile/ThemePicker";
import RegionSetting from "@/components/profile/RegionSetting";
import { readPreferences } from "@/lib/preferences";
import { getRegion, getTimeZone } from "@/lib/locale";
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

  const timeZone = await getTimeZone();
  const [user, stats] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        displayName: true,
        username: true,
        email: true,
        image: true,
        coverImage: true,
        preferences: true,
        createdAt: true,
      },
    }),
    getUserStats(userId, timeZone),
  ]);
  const savedRegion = readPreferences(user.preferences).region ?? null;
  const detectedRegion = await getRegion(null);

  return (
    <div className="profile-page">
      <ProfileSettingsForm
        user={{
          id: user.id,
          displayName: user.displayName,
          username: user.username,
          email: user.email,
          image: user.image,
          coverImage: user.coverImage,
          memberSince: user.createdAt.toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" }),
        }}
      />

      <StatsRow stats={stats} />

      <section className="card" aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="card-title">
          Theme
        </h2>
        <ThemePicker />
      </section>

      <section className="card" id="region" aria-labelledby="region-heading">
        <h2 id="region-heading" className="card-title">
          Where you watch
        </h2>
        <RegionSetting saved={savedRegion} detected={detectedRegion} />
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
        <SignOutButton className="btn btn-secondary" />
      </section>
    </div>
  );
}
