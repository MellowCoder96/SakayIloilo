import type { Metadata } from "next";
import "@fontsource-variable/oxanium";
import "@fontsource-variable/montserrat";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sakay Iloilo — Your Iloilo commute guide",
  description: "Find the right jeepney or shuttle, check the route on the map, and know where to board and get off in Iloilo.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
