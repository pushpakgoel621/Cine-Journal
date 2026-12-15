import type { Metadata } from "next";
import TitlePage, { titleMetadata } from "@/components/film/TitlePage";

type Props = { params: Promise<{ tmdbId: string }> };

export const generateMetadata = ({ params }: Props): Promise<Metadata> => titleMetadata(params, "movie");

export default function FilmPage({ params }: Props) {
  return <TitlePage params={params} mediaType="movie" />;
}
