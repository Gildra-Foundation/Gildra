/** A game ability icon beside its name. */
export function AbilityIcon({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a local 32 px game icon served as is
  return <img src={src} alt="" width={32} height={32} loading="lazy" decoding="async" style={{ flex: "none", borderRadius: 6 }} />;
}
