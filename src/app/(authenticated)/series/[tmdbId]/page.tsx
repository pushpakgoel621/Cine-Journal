import type { Metadata } from "next";
import TitlePage, { titleMetadata } from "@/components/film/TitlePage";

type Props = { params: Promise<{ tmdbId: string }> };

export const generateMetadata = ({ params }: Props): Promise<Metadata> => titleMetadata(params, "tv");

export default function SeriesPage({ params }: Props) {
  return <TitlePage params={params} mediaType="tv" />;
}
