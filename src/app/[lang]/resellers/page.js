import { permanentRedirect } from "next/navigation";
import { getLang } from "@/lib/i18n";

// The former resellers page now lives at /{lang}/purchase/.
export default async function ResellersRedirect({ params }) {
  const lang = getLang((await params).lang);
  permanentRedirect(`/${lang}/purchase/`);
}
