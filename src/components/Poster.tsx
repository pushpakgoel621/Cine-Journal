import Image from "next/image";
import Icon from "@/components/Icon";

// Hosts listed in next.config.ts images.remotePatterns; their posters are
// resized and cached by next/image. Any other URL falls back to a plain <img>.
const OPTIMIZED_HOSTS = ["image.tmdb.org", "res.cloudinary.com", "lh3.googleusercontent.com"];

export function canOptimize(src: string) {
  try {
    const { protocol, hostname } = new URL(src);
    return protocol === "https:" && OPTIMIZED_HOSTS.includes(hostname);
  } catch {
    return false;
  }
}

/** A 2:3 movie poster that fills its parent, with a titled placeholder when there's no image. */
export default function Poster({
  src,
  title,
  sizes = "(max-width: 768px) 50vw, 200px",
  priority = false,
}: {
  src: string | null;
  title: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (!src) {
    return (
      <div className="poster-placeholder">
        <Icon name="film" size={28} />
        <span className="poster-placeholder-title">{title}</span>
      </div>
    );
  }

  if (canOptimize(src)) {
    return <Image src={src} alt={title} fill sizes={sizes} className="poster-img" priority={priority} />;
  }

  // eslint-disable-next-line @next/next/no-img-element -- host not in remotePatterns
  return <img src={src} alt={title} className="poster-img" loading="lazy" decoding="async" />;
}
