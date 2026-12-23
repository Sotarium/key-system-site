// Format a USD base price in the visitor's local currency.
// money = { currency, rate, locale } from the server.
export function fmtMoney(usd, money) {
  const amount = Number(usd);
  const currency = money?.currency || "USD";
  const rate = Number(money?.rate) || 1;
  const locale = money?.locale && money.locale !== "en" ? money.locale : undefined;
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount * rate);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}
