import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChillyZR — License Manager",
  description: "ChillyZR license administration panel"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
