import { redirect } from "next/navigation";
import { getLang } from "@/lib/i18n";

export default async function BoosterPage({ params, searchParams }) {
  const lang = getLang((await params).lang);
  const incoming = await searchParams;
  const query = new URLSearchParams();

  for (const key of ["lockr", "state"]) {
    const value = incoming?.[key];
    if (typeof value === "string" && value) query.set(key, value);
  }

  const suffix = query.size ? `?${query.toString()}` : "";
  redirect(`/${encodeURIComponent(lang)}/free/${suffix}`);
}
