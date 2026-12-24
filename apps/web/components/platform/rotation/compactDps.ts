/** 1234567 → "1.23M", 45600 → "46K". */
export const compactDps = (value: number) => value >= 1_000_000 ? `${(value / 1_000_000).toFixed(2)}M` : `${Math.round(value / 1_000)}K`;
