import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUserStats } from "@/lib/stats";
import { HALL_OF_FAME_MIN_RATING } from "@/lib/constants";
import ShareProfile from "@/components/profile/ShareProfile";
import Banner from "@/components/profile/Banner";
import Avatar from "@/components/Avatar";
import Poster from "@/components/Poster";
import StatsRow from "@/components/StatsRow";
import { Stars } from "@/components/StarRating";

type Props = { params: Promise<{ username: string }> };

async function getProfile(username: string) {
  // Only public fields: never email, preferences or review text.
  // Case-insensitive: usernames made before lowercasing was enforced may have capitals.
  return prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: {
      id: true,
      displayName: true,
      username: true,
      image: true,
      coverImage: true,
      collections: {
        where: { isPublic: true },
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, description: true, _count: { select: { items: true } } },
      },
      watchLogs: {
        where: { watchStatus: "WATCHED", rating: { gte: HALL_OF_FAME_MIN_RATING } },
        orderBy: [{ rating: "desc" }, { watchedAt: { sort: "desc", nulls: "last" } }],
        take: 10,
        select: { id: true, title: true, posterUrl: true, rating: true },
      },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const user = await getProfile(username);
  if (!user) return { title: "Profile not found" };

  const description = `${user.displayName}'s film diary and lists on CineJournal.`;
  return {
    title: `${user.displayName} (@${user.username})`,
    description,
    openGraph: {
      title: `${user.displayName} (@${user.username})`,
      description,
      ...(user.image ? { images: [user.image] } : {}),
    },
  };
}

export default async function PublicProfilePage({ params }: Props) {
  const { username } = await params;
  const user = await getProfile(username);
  if (!user) notFound();

  const stats = await getUserStats(user.id);

  return (
    <div className="standalone-page">
      <div className="standalone-inner profile-page">
        <Banner value={user.coverImage} />
        <div className="profile-identity">
          <div className="profile-avatar">
            <Avatar src={user.image} name={user.displayName} size="lg" />
          </div>
          <div className="profile-text">
            <h1 className="profile-name">{user.displayName}</h1>
            <p className="profile-handle">@{user.username}</p>
          </div>
          <div className="profile-actions">
            <ShareProfile path={`/u/${user.username}`} name={user.displayName} />
          </div>
        </div>

        <StatsRow stats={stats} variant="public" />

        <section className="section" aria-labelledby="lists-heading">
          <div className="section-heading">
            <h2 id="lists-heading">Lists</h2>
            <span className="section-rule" aria-hidden="true" />
          </div>
          {user.collections.length > 0 ? (
            <ul className="list-grid">
              {user.collections.map((c) => (
                <li key={c.id} className="list-card">
                  <Link href={`/lists/${c.id}`} className="list-card-link">
                    <h3 className="list-card-title">{c.title}</h3>
                    {c.description && <p className="list-card-desc">{c.description}</p>}
                  </Link>
                  <div className="list-card-meta">
                    <span>
                      {c._count.items} {c._count.items === 1 ? "film" : "films"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="section-empty">No public lists yet.</p>
          )}
        </section>

        <section className="section" aria-labelledby="favourites-heading">
          <div className="section-heading">
            <h2 id="favourites-heading">Favourites</h2>
            <span className="section-rule" aria-hidden="true" />
          </div>
          {user.watchLogs.length > 0 ? (
            <div className="shelf">
              {user.watchLogs.map((log) => (
                <figure key={log.id} className="shelf-item">
                  <div className="poster-frame">
                    <div className="poster">
                      <Poster src={log.posterUrl} title={log.title} sizes="(max-width: 768px) 45vw, 240px" />
                    </div>
                  </div>
                  <figcaption>
                    <span className="shelf-title">{log.title}</span>
                    <Stars rating={log.rating ?? 0} />
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="section-empty">No favourites yet.</p>
          )}
        </section>

        <p className="standalone-footer">
          <Link href="/">Keep your own film diary on CineJournal</Link>
        </p>
      </div>
    </div>
  );
}
