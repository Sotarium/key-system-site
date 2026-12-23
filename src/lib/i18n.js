import { LANG_ALIASES } from "./lang-aliases";

// Any valid BCP-47 language tag: 2-3 letter language, optional script/region/variant subtags.
// Examples: en, fr, sw, haw, yue, zh-Hant, sr-Latn-RS, pt-BR, tlh.
export const LANG_RE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;

// Languages written right-to-left.
const RTL_LANGS = new Set([
  "ar", "arc", "arz", "ary", "ckb", "dv", "fa", "he", "ks", "ps", "sd",
  "ug", "ur", "yi", "prs", "syr", "nqo", "hnd", "sdh", "khw",
]);

// Normalize any language tag to its canonical form ("PT_br" -> "pt-BR", "ZH-tw" -> "zh-Hant").
export function getLang(lang) {
  if (!lang || typeof lang !== "string") return "en";
  let clean = lang.trim().replace(/_/g, "-");
  try {
    clean = decodeURIComponent(clean);
  } catch {}
  if (!LANG_RE.test(clean)) return "en";
  const parts = clean.split("-");
  parts[0] = parts[0].toLowerCase();
  for (let i = 1; i < parts.length; i += 1) {
    parts[i] = parts[i].length === 4 ? parts[i][0].toUpperCase() + parts[i].slice(1).toLowerCase() : parts[i].toUpperCase();
  }
  const tag = parts.join("-");
  return LANG_ALIASES[tag.toLowerCase()] || LANG_ALIASES[parts[0]] || tag;
}

export function baseLang(lang) {
  return String(lang || "en").split("-")[0].toLowerCase();
}

export function isRTL(lang) {
  return RTL_LANGS.has(baseLang(lang));
}

// Plan-title banners are drawn as SVG text; negative tracking breaks Arabic and CJK script.
export function bannerTracking(lang) {
  const base = baseLang(lang);
  return isRTL(lang) || ["zh", "ja", "ko", "yue"].includes(base) ? 0 : -5;
}

const BASE = {
  brand: "KeySystem", pickPlan: "Pick your plan.", homeSub: "Claim a free key or upgrade for instant, uninterrupted access.",
  freeKey: "Free key", purchase: "Purchase", instant: "Instant", keyDelivery: "Key delivery",
  coinsLabel: "4 Coins", liveApi: "Live API", autoVerify: "Auto verification", allSubs: "All Subscriptions",
  days7: "7 Days", days30: "30 Days", lifetime: "Lifetime", from: "From", checkout: "Checkout",
  sendWhere: "Where should we send your key?", email: "Email", validEmail: "Enter a valid email address.",
  paymentMethod: "Payment method", crypto: "Crypto", orderSummary: "Order summary", subtotal: "Subtotal",
  total: "Total", pay: "Pay", payment: "Payment", orderComplete: "Order complete", currency: "Currency",
  amount: "Amount", address: "Address", copy: "Copy", copied: "Copied", timeLeft: "Time left",
  status: "Status", paid: "Paid", sentPayment: "I have sent the payment", checking: "Checking...",
  yourKey: "Your license key", license: "License", activeLicense: "Active License", validUntil: "Valid Until",
  timeRemaining: "Time Remaining", chooseTier: "Choose a license tier below.", get: "Get", creating: "Creating...",
};

export const DICT = {
  en: BASE,
  fr: {
    ...BASE, pickPlan: "Choisissez votre plan.", homeSub: "Obtenez une clé gratuite ou passez à un accès illimité.",
    freeKey: "Clé gratuite", purchase: "Acheter", instant: "Instantané", keyDelivery: "Livraison de clé",
    coinsLabel: "4 Cryptos", liveApi: "API en direct", autoVerify: "Vérification auto", allSubs: "Tous les abonnements",
    days7: "7 Jours", days30: "30 Jours", lifetime: "À vie", from: "À partir de", checkout: "Paiement",
    sendWhere: "Où envoyer votre clé ?", email: "E-mail", validEmail: "Entrez une adresse e-mail valide.",
    paymentMethod: "Moyen de paiement", orderSummary: "Résumé de la commande", subtotal: "Sous-total",
    pay: "Payer", payment: "Paiement", orderComplete: "Commande terminée", currency: "Devise",
    amount: "Montant", address: "Adresse", copy: "Copier", copied: "Copié", timeLeft: "Temps restant",
    status: "Statut", paid: "Payé", sentPayment: "J'ai envoyé le paiement", checking: "Vérification...",
    yourKey: "Votre clé de licence", license: "Licence", activeLicense: "Licence active", validUntil: "Valide jusqu'au",
    timeRemaining: "Temps restant", chooseTier: "Choisissez une formule ci-dessous.", get: "Obtenir", creating: "Création...",
  },
  es: {
    ...BASE, pickPlan: "Elige tu plan.", homeSub: "Obtén una clave gratis o mejora tu plan para acceso inmediato.",
    freeKey: "Clave gratis", purchase: "Comprar", instant: "Instantáneo", keyDelivery: "Entrega de clave",
    coinsLabel: "4 Criptos", liveApi: "API en vivo", autoVerify: "Verificación auto", allSubs: "Todas las suscripciones",
    days7: "7 Días", days30: "30 Días", lifetime: "De por vida", from: "Desde", checkout: "Pago",
    sendWhere: "¿Dónde enviamos tu clave?", email: "Correo", validEmail: "Introduce un correo válido.",
    paymentMethod: "Método de pago", crypto: "Cripto", orderSummary: "Resumen del pedido",
    pay: "Pagar", payment: "Pago", orderComplete: "Pedido completado", currency: "Moneda",
    amount: "Cantidad", address: "Dirección", copy: "Copiar", copied: "Copiado", timeLeft: "Tiempo restante",
    status: "Estado", paid: "Pagado", sentPayment: "Ya envié el pago", checking: "Verificando...",
    yourKey: "Tu clave de licencia", license: "Licencia", activeLicense: "Licencia activa", validUntil: "Válida hasta",
    timeRemaining: "Tiempo restante", chooseTier: "Elige un plan abajo.", get: "Obtener", creating: "Creando...",
  },
  de: {
    ...BASE, pickPlan: "Wähle deinen Plan.", homeSub: "Hol dir einen kostenlosen Schlüssel oder upgrade für sofortigen Zugang.",
    freeKey: "Gratis-Key", purchase: "Kaufen", allSubs: "Alle Abonnements", days7: "7 Tage", days30: "30 Tage",
    lifetime: "Lebenslang", from: "Ab", checkout: "Kasse", sendWhere: "Wohin sollen wir deinen Key senden?",
    email: "E-Mail", validEmail: "Gib eine gültige E-Mail-Adresse ein.", paymentMethod: "Zahlungsmethode",
    orderSummary: "Bestellübersicht", subtotal: "Zwischensumme", total: "Gesamt", pay: "Bezahlen", payment: "Zahlung",
    orderComplete: "Bestellung abgeschlossen", currency: "Währung", amount: "Betrag", address: "Adresse",
    copy: "Kopieren", copied: "Kopiert", timeLeft: "Verbleibende Zeit", status: "Status", paid: "Bezahlt",
    sentPayment: "Ich habe bezahlt", checking: "Prüfen...", yourKey: "Dein Lizenzschlüssel", license: "Lizenz",
    activeLicense: "Aktive Lizenz", validUntil: "Gültig bis", timeRemaining: "Verbleibend", get: "Holen", creating: "Erstelle...",
  },
  pt: {
    ...BASE, pickPlan: "Escolha seu plano.", homeSub: "Pegue uma chave grátis ou faça upgrade para acesso imediato.",
    freeKey: "Chave grátis", purchase: "Comprar", allSubs: "Todas as assinaturas", days7: "7 Dias", days30: "30 Dias",
    lifetime: "Vitalício", from: "A partir de", checkout: "Checkout", sendWhere: "Onde enviamos sua chave?",
    paymentMethod: "Forma de pagamento", crypto: "Cripto", orderSummary: "Resumo do pedido", pay: "Pagar",
    payment: "Pagamento", orderComplete: "Pedido concluído", currency: "Moeda", amount: "Valor", address: "Endereço",
    copy: "Copiar", copied: "Copiado", timeLeft: "Tempo restante", status: "Status", paid: "Pago",
    sentPayment: "Já enviei o pagamento", checking: "Verificando...", yourKey: "Sua chave de licença",
    license: "Licença", activeLicense: "Licença ativa", validUntil: "Válida até", timeRemaining: "Tempo restante",
    get: "Obter", creating: "Criando...",
  },
  it: {
    ...BASE, pickPlan: "Scegli il tuo piano.", homeSub: "Ottieni una chiave gratuita o passa a un piano completo.",
    freeKey: "Chiave gratis", purchase: "Acquista", allSubs: "Tutti gli abbonamenti", days7: "7 Giorni", days30: "30 Giorni",
    lifetime: "A vita", from: "Da", checkout: "Cassa", sendWhere: "Dove inviamo la tua chiave?",
    paymentMethod: "Metodo di pagamento", orderSummary: "Riepilogo ordine", pay: "Paga", payment: "Pagamento",
    orderComplete: "Ordine completato", currency: "Valuta", amount: "Importo", address: "Indirizzo",
    copy: "Copia", copied: "Copiato", timeLeft: "Tempo rimasto", status: "Stato", paid: "Pagato",
    sentPayment: "Ho inviato il pagamento", checking: "Verifica...", yourKey: "La tua chiave di licenza",
    license: "Licenza", activeLicense: "Licenza attiva", validUntil: "Valida fino al", timeRemaining: "Tempo rimasto",
    get: "Ottieni", creating: "Creazione...",
  },
  nl: {
    ...BASE, pickPlan: "Kies je plan.", freeKey: "Gratis key", purchase: "Kopen", allSubs: "Alle abonnementen",
    days7: "7 Dagen", days30: "30 Dagen", lifetime: "Levenslang", from: "Vanaf", checkout: "Afrekenen",
    sendWhere: "Waar sturen we je key heen?", paymentMethod: "Betaalmethode", orderSummary: "Besteloverzicht",
    subtotal: "Subtotaal", total: "Totaal", pay: "Betalen", payment: "Betaling", orderComplete: "Bestelling voltooid",
    currency: "Valuta", amount: "Bedrag", address: "Adres", copy: "Kopiëren", copied: "Gekopieerd",
    timeLeft: "Tijd over", paid: "Betaald", sentPayment: "Ik heb betaald", checking: "Controleren...",
    yourKey: "Je licentiesleutel", license: "Licentie", activeLicense: "Actieve licentie", validUntil: "Geldig tot",
    timeRemaining: "Resterend", get: "Kies", creating: "Bezig...",
  },
  ru: {
    ...BASE, pickPlan: "Выберите план.", homeSub: "Получите бесплатный ключ или оформите полный доступ.",
    freeKey: "Бесплатный ключ", purchase: "Купить", allSubs: "Все подписки", days7: "7 дней", days30: "30 дней",
    lifetime: "Навсегда", from: "От", checkout: "Оплата", sendWhere: "Куда отправить ключ?",
    paymentMethod: "Способ оплаты", crypto: "Крипта", orderSummary: "Сводка заказа", subtotal: "Подытог",
    total: "Итого", pay: "Оплатить", payment: "Оплата", orderComplete: "Заказ выполнен", currency: "Валюта",
    amount: "Сумма", address: "Адрес", copy: "Копировать", copied: "Скопировано", timeLeft: "Осталось времени",
    status: "Статус", paid: "Оплачено", sentPayment: "Я отправил оплату", checking: "Проверка...",
    yourKey: "Ваш лицензионный ключ", license: "Лицензия", activeLicense: "Активная лицензия", validUntil: "Действует до",
    timeRemaining: "Осталось", get: "Получить", creating: "Создание...",
  },
  uk: {
    ...BASE, pickPlan: "Оберіть план.", freeKey: "Безкоштовний ключ", purchase: "Купити", allSubs: "Усі підписки",
    days7: "7 днів", days30: "30 днів", lifetime: "Назавжди", from: "Від", checkout: "Оплата",
    sendWhere: "Куди надіслати ключ?", paymentMethod: "Спосіб оплати", orderSummary: "Підсумок замовлення",
    total: "Разом", pay: "Оплатити", payment: "Оплата", orderComplete: "Замовлення виконано", currency: "Валюта",
    amount: "Сума", address: "Адреса", copy: "Копіювати", copied: "Скопійовано", timeLeft: "Залишилось",
    paid: "Оплачено", sentPayment: "Я надіслав оплату", checking: "Перевірка...", yourKey: "Ваш ключ ліцензії",
    license: "Ліцензія", activeLicense: "Активна ліцензія", validUntil: "Діє до", timeRemaining: "Залишилось",
  },
  pl: {
    ...BASE, pickPlan: "Wybierz plan.", freeKey: "Darmowy klucz", purchase: "Kup", allSubs: "Wszystkie subskrypcje",
    days7: "7 Dni", days30: "30 Dni", lifetime: "Dożywotnio", from: "Od", checkout: "Kasa",
    sendWhere: "Gdzie wysłać klucz?", paymentMethod: "Metoda płatności", orderSummary: "Podsumowanie",
    total: "Razem", pay: "Zapłać", payment: "Płatność", orderComplete: "Zamówienie gotowe", currency: "Waluta",
    amount: "Kwota", address: "Adres", copy: "Kopiuj", copied: "Skopiowano", timeLeft: "Pozostało",
    paid: "Opłacono", sentPayment: "Wysłałem płatność", checking: "Sprawdzanie...", yourKey: "Twój klucz licencji",
    license: "Licencja", activeLicense: "Aktywna licencja", validUntil: "Ważna do", timeRemaining: "Pozostało",
  },
  tr: {
    ...BASE, pickPlan: "Planını seç.", freeKey: "Ücretsiz anahtar", purchase: "Satın al", allSubs: "Tüm Abonelikler",
    days7: "7 Gün", days30: "30 Gün", lifetime: "Ömür boyu", from: "Başlangıç", checkout: "Ödeme",
    sendWhere: "Anahtarın nereye gönderilsin?", paymentMethod: "Ödeme yöntemi", crypto: "Kripto",
    orderSummary: "Sipariş özeti", total: "Toplam", pay: "Öde", payment: "Ödeme", orderComplete: "Sipariş tamamlandı",
    currency: "Para birimi", amount: "Tutar", address: "Adres", copy: "Kopyala", copied: "Kopyalandı",
    timeLeft: "Kalan süre", paid: "Ödendi", sentPayment: "Ödemeyi gönderdim", checking: "Kontrol ediliyor...",
    yourKey: "Lisans anahtarın", license: "Lisans", activeLicense: "Aktif Lisans", validUntil: "Geçerlilik",
    timeRemaining: "Kalan Süre",
  },
  ar: {
    ...BASE, pickPlan: "اختر خطتك.", freeKey: "مفتاح مجاني", purchase: "شراء", allSubs: "جميع الاشتراكات",
    days7: "7 أيام", days30: "30 يومًا", lifetime: "مدى الحياة", from: "من", checkout: "الدفع",
    sendWhere: "أين نرسل مفتاحك؟", email: "البريد الإلكتروني", paymentMethod: "طريقة الدفع", crypto: "عملات رقمية",
    orderSummary: "ملخص الطلب", total: "الإجمالي", pay: "ادفع", payment: "الدفع", orderComplete: "اكتمل الطلب",
    currency: "العملة", amount: "المبلغ", address: "العنوان", copy: "نسخ", copied: "تم النسخ",
    timeLeft: "الوقت المتبقي", paid: "مدفوع", sentPayment: "لقد أرسلت الدفع", checking: "جارٍ التحقق...",
    yourKey: "مفتاح الترخيص", license: "الترخيص", activeLicense: "ترخيص نشط", validUntil: "صالح حتى",
    timeRemaining: "الوقت المتبقي",
  },
  hi: {
    ...BASE, pickPlan: "अपना प्लान चुनें।", freeKey: "फ्री की", purchase: "खरीदें", allSubs: "सभी सब्सक्रिप्शन",
    days7: "7 दिन", days30: "30 दिन", lifetime: "लाइफटाइम", from: "से", checkout: "चेकआउट",
    sendWhere: "आपकी की कहाँ भेजें?", paymentMethod: "भुगतान विधि", orderSummary: "ऑर्डर सारांश",
    total: "कुल", pay: "भुगतान करें", payment: "भुगतान", orderComplete: "ऑर्डर पूरा हुआ", currency: "मुद्रा",
    amount: "राशि", address: "पता", copy: "कॉपी", copied: "कॉपी हो गया", timeLeft: "शेष समय",
    paid: "भुगतान किया", sentPayment: "मैंने भुगतान भेज दिया है", checking: "जाँच हो रही है...",
    yourKey: "आपकी लाइसेंस की", license: "लाइसेंस", activeLicense: "सक्रिय लाइसेंस",
  },
  zh: {
    ...BASE, pickPlan: "选择您的方案。", homeSub: "领取免费密钥或升级获取即时无限访问。", freeKey: "免费密钥",
    purchase: "购买", allSubs: "所有订阅", days7: "7 天", days30: "30 天", lifetime: "永久", from: "起",
    checkout: "结账", sendWhere: "将密钥发送到哪里？", email: "邮箱", paymentMethod: "支付方式", crypto: "加密货币",
    orderSummary: "订单摘要", subtotal: "小计", total: "总计", pay: "支付", payment: "支付", orderComplete: "订单完成",
    currency: "币种", amount: "金额", address: "地址", copy: "复制", copied: "已复制", timeLeft: "剩余时间",
    status: "状态", paid: "已支付", sentPayment: "我已发送付款", checking: "验证中...", yourKey: "您的许可证密钥",
    license: "许可证", activeLicense: "有效许可证", validUntil: "有效期至", timeRemaining: "剩余时间",
    get: "获取", creating: "生成中...",
  },
  ja: {
    ...BASE, pickPlan: "プランを選択。", freeKey: "無料キー", purchase: "購入", allSubs: "すべてのサブスク",
    days7: "7日間", days30: "30日間", lifetime: "永久", from: "価格", checkout: "チェックアウト",
    sendWhere: "キーの送信先", email: "メール", paymentMethod: "お支払い方法", crypto: "暗号資産",
    orderSummary: "注文概要", subtotal: "小計", total: "合計", pay: "支払う", payment: "お支払い",
    orderComplete: "注文完了", currency: "通貨", amount: "金額", address: "アドレス", copy: "コピー",
    copied: "コピー済", timeLeft: "残り時間", status: "状態", paid: "支払済", sentPayment: "送金しました",
    checking: "確認中...", yourKey: "ライセンスキー", license: "ライセンス", activeLicense: "有効",
    validUntil: "有効期限", timeRemaining: "残り時間",
  },
  ko: {
    ...BASE, pickPlan: "요금제를 선택하세요.", freeKey: "무료 키", purchase: "구매", allSubs: "전체 구독",
    days7: "7일", days30: "30일", lifetime: "평생", from: "시작가", checkout: "결제",
    sendWhere: "키를 받을 이메일", email: "이메일", paymentMethod: "결제 수단", crypto: "암호화폐",
    orderSummary: "주문 요약", subtotal: "소계", total: "합계", pay: "결제하기", payment: "결제",
    orderComplete: "주문 완료", currency: "통화", amount: "금액", address: "주소", copy: "복사",
    copied: "복사됨", timeLeft: "남은 시간", status: "상태", paid: "결제됨", sentPayment: "결제를 보냈습니다",
    checking: "확인 중...", yourKey: "라이선스 키", license: "라이선스", activeLicense: "활성",
    validUntil: "만료일", timeRemaining: "남은 시간",
  },
};

export function t(lang) {
  const code = getLang(lang);
  return DICT[code] || DICT[baseLang(code)] || BASE;
}
