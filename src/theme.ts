// Gecko Pocket: "Pocket theater". Charcoal stage, glass surfaces, jewel color as emitted light.
export const C = {
  canvas: "#111111",
  lit: "rgba(255,255,255,0.06)",
  litSolid: "#1f1f1f",
  edge: "rgba(255,255,255,0.08)",
  text: "#ffffff",
  support: "#9f9f9f",
  dim: "#787878",
  up: "#2fd27a",
  down: "#ff5c5c",
};
// One jewel per feature. Used on medallions, rings, active tab icons and charts only.
export const J = { amber: "#ff9900", violet: "#a615d4", teal: "#14968a", blue: "#3c70d8" } as const;
export type Jewel = keyof typeof J;
export const R = { pill: 80, card: 24, emblem: 16 };
export const F = { m: "Nunito_500Medium", s: "Nunito_600SemiBold", b: "Nunito_700Bold" } as const;
export const NUM = { fontVariant: ["tabular-nums"] as ("tabular-nums")[] };
export const tone = (n: number | null | undefined) => (n === null || n === undefined || n === 0 ? C.support : n > 0 ? C.up : C.down);
