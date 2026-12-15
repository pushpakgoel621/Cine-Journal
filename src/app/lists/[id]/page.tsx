import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import ListItemsClient from "@/components/collections/ListItemsClient";
import ListSettings from "@/components/collections/ListSettings";
import LibraryTabs from "@/components/library/LibraryTabs";
import AppShell from "@/components/AppShell";

type Props = { params: Promise<{ id: string }> };

async function getVisibleCollection(id: string) {
  const [collection, session] = await Promise.all([
    prisma.collection.findUnique({
      where: { id },
      include: {
        user: { select: { displayName: true, username: true, image: true } },
        items: {
          orderBy: [{ order: "asc" }, { id: "asc" }],
          // Only what's safe to show anyone: no review text.
          select: {
            watchLog: {
              select: { id: true, tmdbId: true, mediaType: true, title: true, posterUrl: true, genre: true, genres: true, rating: true, watchStatus: true, watchedAt: true },
            },
          },
        },
      },
    }),
    auth(),
  ]);
  const isOwner = !!collection && session?.user?.id === collection.userId;
  if (!collection || (!collection.isPublic && !isOwner)) return null;
  return { collection, isOwner, userId: session?.user?.id };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getVisibleCollection((await params).id);
  if (!result) return { title: "List not found" };
  const { collection } = result;
  return {
    title: `${collection.title} — a list by ${collection.user.displayName}`,
    description: collection.description ?? `${collection.items.length} films`,
  };
}

export default async function ListPage({ params }: Props) {
  const result = await getVisibleCollection((await params).id);
  if (!result) notFound();
  const { collection, isOwner, userId } = result;

  const content = (
    <>
      <div className="standalone-inner">
        {isOwner && <LibraryTabs />}
        <nav className="back-link">
          <Link href={isOwner ? "/my-list" : collection.user.username ? `/u/${collection.user.username}` : "/"}>
            <Icon name="arrowLeft" size={18} />
            {isOwner ? "My Lists" : `${collection.user.displayName}'s profile`}
          </Link>
        </nav>

        <header className="page-header page-header-ruled">
          <p className="eyebrow">
            {collection.isPublic ? "A list" : "A private list"} · {collection.items.length}{" "}
            {collection.items.length === 1 ? "film" : "films"}
          </p>
          <h1>{collection.title}</h1>
          {collection.description && <p className="page-subtitle">{collection.description}</p>}
          <p className="list-owner">
            <Avatar src={collection.user.image} name={collection.user.displayName} size="sm" />
            Kept by {collection.user.displayName}
          </p>
          {isOwner && (
            <ListSettings
              id={collection.id}
              title={collection.title}
              description={collection.description}
              isPublic={collection.isPublic}
            />
          )}
        </header>

        <ListItemsClient
          collectionId={collection.id}
          isOwner={isOwner}
          items={collection.items.map((i) => ({
            ...i.watchLog,
            watchedAt: i.watchLog.watchedAt?.toISOString() ?? null,
          }))}
        />
      </div>
    </>
  );

  // Signed-in visitors keep the site navigation; everyone else gets the bare public page.
  return userId ? <AppShell userId={userId}>{content}</AppShell> : <div className="standalone-page">{content}</div>;
}
