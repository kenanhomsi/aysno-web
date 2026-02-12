import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Newforce CRM",
  description: "CRM - Customer Relationship Management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
