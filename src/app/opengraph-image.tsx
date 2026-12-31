import { poster } from "@/lib/server/og";
export const alt = "Merrinow: 365 candles, one is yours"; export const size = { width: 1200, height: 630 }; export const contentType = "image/jpeg";
export default function Image() { return poster({ art: "link-party", title: "365 candles. One is yours.", line: "The 2027 birthday challenge" }); }
