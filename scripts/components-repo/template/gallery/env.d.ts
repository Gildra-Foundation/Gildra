declare module "virtual:props" {
  const props: Record<string, { file: string; about: string; types: string; props: { name: string; type: string; optional: boolean; fallback?: string; about: string }[] }>;
  export default props;
}
declare module "virtual:art" {
  type Measure =
    | { kind: "picture"; window: number[]; clip: string }
    | { kind: "rail"; width: number; height: number; bands: number[] }
    | { kind: "plate"; slice: [number, number, number, number]; rail: [number, number, number, number]; carved: boolean };
  const art: { files: { file: string; width: number; height: number }[]; frames: Record<string, Measure> };
  export default art;
}
