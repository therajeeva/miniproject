import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Tourist Safety System - Real-time Monitoring",
  description: "Advanced 3D real-time tourist safety monitoring and alert system",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} font-sans antialiased bg-gradient-to-br from-gray-900 via-black to-gray-900`}
      >
        {children}
      </body>
    </html>
  );
}
