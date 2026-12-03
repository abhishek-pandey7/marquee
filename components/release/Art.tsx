import Image, { type ImageProps } from "next/image";

/**
 * Local artwork goes through next/image optimization. Anything else (a remote
 * URL or a file the studio just dropped into the builder) is shown as-is.
 */
export function Art({ src, alt, ...rest }: Omit<ImageProps, "src"> & { src: string }) {
  const local = src.startsWith("/");
  return <Image src={src} alt={alt} unoptimized={!local} {...rest} />;
}
