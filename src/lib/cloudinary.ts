import type { ImageLoader } from "next/image";

// https://res.cloudinary.com/<cloud>/image/upload/<rest>
const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

/**
 * Asks Cloudinary for a resized, compressed copy (WebP/AVIF where supported) at the width
 * Next.js needs. The uploaded originals are 5–10 MB each; sending them through the Next image
 * optimizer made list pages slow and some cards timed out and showed no picture.
 */
export const cloudinaryLoader: ImageLoader = ({ src, width, quality }) => {
  const match = src.match(CLOUDINARY_UPLOAD);
  if (!match) return src;
  return `${match[1]}f_auto,q_${quality ?? "auto"},c_limit,w_${width}/${match[2]}`;
};

/** The loader to pass to next/image for this src: Cloudinary's own resizing, or the default. */
export const imageLoaderFor = (src?: string | null): ImageLoader | undefined =>
  src && CLOUDINARY_UPLOAD.test(src) ? cloudinaryLoader : undefined;
