import Image from "next/image";

/** The CineJournal logo (same artwork as the favicon). */
export default function BrandMark() {
  return <Image src="/logo.png" alt="" width={394} height={238} priority className="brand-mark" />;
}
