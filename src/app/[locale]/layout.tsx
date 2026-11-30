import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { EditorialShell } from "@/features/portfolio/editorial-shell";
import { isLocale } from "@/lib/locales";
import { getPortfolio } from "@/server/repositories/portfolio";
import { createContactToken } from "@/server/services/contact-token";

export const dynamic = "force-dynamic";

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [payload, contactToken] = await Promise.all([getPortfolio(locale), createContactToken()]);

  return (
    <EditorialShell payload={payload} contactToken={contactToken}>
      {children}
    </EditorialShell>
  );
}
