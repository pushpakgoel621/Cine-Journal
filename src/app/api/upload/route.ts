import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireUserId } from "@/lib/api";

const MAX_BYTES = 5 * 1024 * 1024;

// Identify the real file type from its first bytes instead of trusting the browser.
function sniffImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

async function sha1Hex(input: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function POST(request: NextRequest) {
  const userId = await requireUserId();
  if (userId instanceof NextResponse) return userId;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return jsonError("Image upload is not configured.", 503);
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return jsonError("No file provided", 400);
    if (file.size > MAX_BYTES) return jsonError("File size must be under 5 MB", 400);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniffImageType(bytes);
    if (!type) return jsonError("Only JPEG, PNG and WebP images are allowed", 400);

    const timestamp = Math.round(Date.now() / 1000);
    const folder = `cinejournal/${userId}`;
    const signature = await sha1Hex(`folder=${folder}&timestamp=${timestamp}${apiSecret}`);

    const upload = new FormData();
    upload.append("file", new Blob([bytes], { type }));
    upload.append("api_key", apiKey);
    upload.append("timestamp", String(timestamp));
    upload.append("signature", signature);
    upload.append("folder", folder);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: upload,
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      console.error("Cloudinary error:", await res.text());
      return jsonError("Upload failed", 502);
    }

    const result = await res.json();
    return NextResponse.json({ url: result.secure_url, publicId: result.public_id });
  } catch (error) {
    console.error("Upload error:", error);
    return jsonError("Upload failed", 500);
  }
}
