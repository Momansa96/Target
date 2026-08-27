import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { frFR } from "@clerk/localizations";

import { MobileNav } from "@/components/MobileNav";
import { SiteHeader } from "@/components/SiteHeader";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Balise — les offres tech qui vous correspondent",
  description:
    "Chaque matin, les offres d'emploi tech qui correspondent a votre profil, poussees directement sur votre telephone.",
  manifest: "/manifest.webmanifest",
  // iOS ne lit pas le manifeste : sans ces deux declarations, "Ajouter a
  // l'ecran d'accueil" produit une icone generique et rouvre Safari avec sa
  // barre d'adresse, au lieu de la fenetre autonome qu'exige le push iOS.
  appleWebApp: { capable: true, title: "Balise", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  // La couleur suit le theme du systeme, comme la palette de globals.css : une
  // seule valeur laisserait la barre d'etat de l'application installee en
  // desaccord avec l'interface dans l'un des deux themes.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // localization: l'interface Clerk est en anglais par defaut, y compris les
    // messages d'erreur de connexion, qui sont ce que l'utilisateur lit en
    // premier quand quelque chose se passe mal.
    <ClerkProvider localization={frFR}>
      <html
        lang="fr"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="flex min-h-full flex-col pb-16 sm:pb-0">
          <SiteHeader />
          {children}
          <MobileNav />
        </body>
      </html>
    </ClerkProvider>
  );
}
