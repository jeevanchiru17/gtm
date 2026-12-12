import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reply Desk — Reddit approve-and-post demo",
  description: "Finds relevant Reddit threads, drafts replies with Claude, posts only after human approval.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
