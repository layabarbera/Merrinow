import type { Finish, Rarity, SceneName } from "./types";
export const SCENE_NAMES: SceneName[] = ["cake", "bouquet", "giftbox", "fireworks", "star", "hearts", "trophy", "crown", "teddy", "universe", "confetti", "card", "vinyl", "birthstone", "watch", "sunrise"];
/** Scenes that need a dark backdrop to read. */
export const NIGHT: SceneName[] = ["fireworks", "universe", "star", "vinyl", "birthstone", "watch", "sunrise"];
export const thumb = (g: { scene: SceneName; thumbnail: string | null }) => g.thumbnail ?? `/gifts/${g.scene}.webp`;
export const RARITY: Record<Rarity, { name: string; rule: string; tag: string }> = {
  everyday: { name: "Everyday", rule: "Send as many as you like.", tag: "bg-cream text-wine" },
  rare: { name: "Rare", rule: "Send as many as you like. Every single one has its own number.", tag: "bg-raspberry text-white" },
  legendary: { name: "Legendary", rule: "A fixed number for the whole year. When they run out, they are gone.", tag: "bg-cherry text-white" },
  oneday: { name: "One day only", rule: "Send as many as you like today. Never given again after that.", tag: "bg-butter text-wine" },
};
export const FINISH: Record<Finish, { name: string; swatch: string }> = { gold: { name: "Gold", swatch: "#e0a83e" }, silver: { name: "Silver", swatch: "#d5dae3" }, rose: { name: "Rose gold", swatch: "#e39a80" }, black: { name: "Black", swatch: "#17121a" }, cherry: { name: "Cherry", swatch: "#d00530" }, blue: { name: "Blue", swatch: "#2536f0" }, butter: { name: "Butter", swatch: "#ffcf2e" } };
export const GEMS: [string, string][] = [["Garnet", "#a3102c"], ["Amethyst", "#7d3bd6"], ["Aquamarine", "#46c9e0"], ["Diamond", "#e9f2ff"], ["Emerald", "#0c9a56"], ["Alexandrite", "#5d4fd0"], ["Ruby", "#d80d34"], ["Peridot", "#93c51f"], ["Sapphire", "#1a3bd8"], ["Tourmaline", "#ee4f98"], ["Citrine", "#f2a01a"], ["Topaz", "#2b90ec"]];
export const gemOf = (date: string) => GEMS[(Number(date.slice(5, 7)) || 1) - 1];
