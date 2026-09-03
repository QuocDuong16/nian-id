import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { localeFromAcceptLanguage, MANUAL_LOCALE_COOKIE } from "@/lib/detect-locale";

export default async function RootPage() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const manual = cookieStore.get(MANUAL_LOCALE_COOKIE)?.value;
  const locale =
    manual === "vi" || manual === "en"
      ? manual
      : localeFromAcceptLanguage(headerStore.get("accept-language"));
  redirect(`/${locale}`);
}
