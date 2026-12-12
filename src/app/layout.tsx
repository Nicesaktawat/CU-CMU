import type {Metadata} from "next";
import {Suspense} from "react";
import {ConvexAuthNextjsServerProvider} from "@/lib/convexAuth";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title:"TourThai — Thailand Trip Planner",
  description:"Plan your Thailand trip and learn the Thai you’ll use along the way."
};

export default function RootLayout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="en"><body>{process.env.NEXT_PUBLIC_CONVEX_URL?
    <Suspense fallback={<p className="app-loading">Loading…</p>}><ConvexAuthNextjsServerProvider>{children}</ConvexAuthNextjsServerProvider></Suspense>
    :children}</body></html>;
}
