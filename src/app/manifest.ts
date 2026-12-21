import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TradePilot — Trading Journal & Analytics",
    short_name: "TradePilot",
    description:
      "A focused trading journal for logging trades, reviewing daily sessions, tracking P&L on a calendar, and uncovering your edge with performance analytics.",
    start_url: "/app",
    display: "standalone",
    background_color: "#070b14",
    theme_color: "#0b111d",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
