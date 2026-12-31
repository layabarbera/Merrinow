import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Merrinow: 365 days, 365 candles", short_name: "Merrinow", description: "Your birthday page for 2027.", start_url: "/", display: "standalone", background_color: "#ff97cb", theme_color: "#ff97cb",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
}
