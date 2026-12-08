import Image from "next/image";
import { canOptimize } from "@/components/Poster";

const PIXELS = { sm: 36, md: 56, lg: 128 } as const;

/** A round profile picture, or the first letter of the name when there's none. */
export default function Avatar({
  src,
  name,
  size = "md",
}: {
  src: string | null;
  name: string;
  size?: keyof typeof PIXELS;
}) {
  const className = `avatar avatar-${size}`;
  if (!src) {
    return (
      <span className={`${className} avatar-initial`} aria-hidden="true">
        {name.trim()[0]?.toUpperCase() ?? "?"}
      </span>
    );
  }
  if (canOptimize(src)) {
    return <Image src={src} alt="" width={PIXELS[size]} height={PIXELS[size]} className={className} />;
  }
  // eslint-disable-next-line @next/next/no-img-element -- host not in remotePatterns
  return <img src={src} alt="" width={PIXELS[size]} height={PIXELS[size]} className={className} />;
}
