import { poster } from "@/lib/server/og";
export const alt = "Merrinow: one of these days is yours"; export const size = { width: 1200, height: 630 }; export const contentType = "image/jpeg";
export default function Image() { return poster({ art: "link-home", title: "One of these days is yours.", line: "The 2027 birthday challenge" }); }
