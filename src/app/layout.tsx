import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { ClientShell } from "@/components/ClientShell";

export const metadata: Metadata = {
  title: "Mustafa Mobiles | Expert Mobile Repairs & Sales Partner",
  description:
    "Expert mobile phone repairs, convenient 20 KM doorstep pickup and delivery, and quality smartphones and mobile accessories at the best prices.",
  icons: {
    icon: [
      { url: "/logo-website.jpg", sizes: "any" },
      { url: "/logo.jpg", sizes: "any" },
    ],
    shortcut: "/logo-website.jpg",
    apple: "/logo-website.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased font-sans selection:bg-accent selection:text-white">
        <CartProvider>
          <ClientShell>{children}</ClientShell>
        </CartProvider>
      </body>
    </html>
  );
}
