export const SUPPORTED_LANGS = ["en", "fr", "es"];

export function getLang(lang) {
  return SUPPORTED_LANGS.includes(lang) ? lang : "en";
}

export const DICT = {
  en: {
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
  },
  fr: {
    brand: "KeySystem", pickPlan: "Choisissez votre plan.", homeSub: "Obtenez une clé gratuite ou passez à un accès illimité.",
    freeKey: "Clé gratuite", purchase: "Acheter", instant: "Instantané", keyDelivery: "Livraison de clé",
    coinsLabel: "4 Cryptos", liveApi: "API en direct", autoVerify: "Vérification auto", allSubs: "Tous les abonnements",
    days7: "7 Jours", days30: "30 Jours", lifetime: "À vie", from: "À partir de", checkout: "Paiement",
    sendWhere: "Où envoyer votre clé ?", email: "E-mail", validEmail: "Entrez une adresse e-mail valide.",
    paymentMethod: "Moyen de paiement", crypto: "Crypto", orderSummary: "Résumé de la commande", subtotal: "Sous-total",
    total: "Total", pay: "Payer", payment: "Paiement", orderComplete: "Commande terminée", currency: "Devise",
    amount: "Montant", address: "Adresse", copy: "Copier", copied: "Copié", timeLeft: "Temps restant",
    status: "Statut", paid: "Payé", sentPayment: "J'ai envoyé le paiement", checking: "Vérification...",
    yourKey: "Votre clé de licence", license: "Licence", activeLicense: "Licence active", validUntil: "Valide jusqu'au",
    timeRemaining: "Temps restant", chooseTier: "Choisissez une formule ci-dessous.", get: "Obtenir", creating: "Création...",
  },
  es: {
    brand: "KeySystem", pickPlan: "Elige tu plan.", homeSub: "Obtén una clave gratis o mejora tu plan para acceso inmediato.",
    freeKey: "Clave gratis", purchase: "Comprar", instant: "Instantáneo", keyDelivery: "Entrega de clave",
    coinsLabel: "4 Criptos", liveApi: "API en vivo", autoVerify: "Verificación auto", allSubs: "Todas las suscripciones",
    days7: "7 Días", days30: "30 Días", lifetime: "De por vida", from: "Desde", checkout: "Pago",
    sendWhere: "¿Dónde enviamos tu clave?", email: "Correo", validEmail: "Introduce un correo válido.",
    paymentMethod: "Método de pago", crypto: "Cripto", orderSummary: "Resumen del pedido", subtotal: "Subtotal",
    total: "Total", pay: "Pagar", payment: "Pago", orderComplete: "Pedido completado", currency: "Moneda",
    amount: "Cantidad", address: "Dirección", copy: "Copiar", copied: "Copiado", timeLeft: "Tiempo restante",
    status: "Estado", paid: "Pagado", sentPayment: "Ya envié el pago", checking: "Verificando...",
    yourKey: "Tu clave de licencia", license: "Licencia", activeLicense: "Licencia activa", validUntil: "Válida hasta",
    timeRemaining: "Tiempo restante", chooseTier: "Elige un plan abajo.", get: "Obtener", creating: "Creando...",
  },
};

export function t(lang) { return DICT[getLang(lang)]; }