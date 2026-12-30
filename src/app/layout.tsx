import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "¡PRINGAO! — ¿Quién es más probable?",
  description:
    "Party game móvil 3D estilo Tomodachi para jugar con amigos sin descargar nada. Vota en secreto y evita la temida Pantalla Roja.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "¡PRINGAO!",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFF4D2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="antialiased tomodachi-wallpaper">{children}</body>
    </html>
  );
}
