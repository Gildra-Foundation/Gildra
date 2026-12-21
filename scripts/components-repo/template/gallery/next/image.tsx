import type { CSSProperties, ImgHTMLAttributes } from "react";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string; fill?: boolean; priority?: boolean; preload?: boolean; quality?: number; unoptimized?: boolean; placeholder?: string; blurDataURL?: string };

/** Stand-ins for next/image in the gallery: a plain picture with the same layout. */
export function getImageProps({ fill, priority, preload, quality, unoptimized, placeholder, blurDataURL, style, ...rest }: Props) {
  void preload; void quality; void unoptimized; void placeholder; void blurDataURL;
  const cover: CSSProperties = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : {};
  return { props: { decoding: "async" as const, loading: priority ? ("eager" as const) : ("lazy" as const), ...rest, style: { ...cover, ...style } } };
}
export default function Image(props: Props) {
  return <img {...getImageProps(props).props} alt={props.alt ?? ""} />;
}
