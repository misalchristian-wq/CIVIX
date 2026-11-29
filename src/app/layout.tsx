import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { PublicChrome } from "@/components/PublicChrome";
import { getSessionProfile } from "@/lib/auth";

export const metadata: Metadata = {
  title: "CIVIX | City Infrastructure Dispatch & Resolution",
  description:
    "AI-assisted city infrastructure issue reporting, administrator verification, and maintenance resolution tracking.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSessionProfile();

  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-app text-primary selection:bg-[#DC2626] selection:text-white">
        <ThemeProvider>
          <PublicChrome profile={session.profile} email={session.email}>
            {children}
          </PublicChrome>
        </ThemeProvider>
      </body>
    </html>
  );
}
