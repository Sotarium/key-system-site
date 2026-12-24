import crypto from "node:crypto";

const DEFAULT_SUPABASE_URL = "https://yftzbdlfbsincnotmsqv.supabase.co";
const KEY_TABLE = "sotarix_license_keys";
const ORDER_TABLE = "sotarix_payment_orders";
const LOCKR_SESSION_TABLE = "sotarix_lockr_sessions";

export const PLAN_DURATION_HOURS = {
  Free: 24,
  "7 Days": 7 * 24,
  Pro: 30 * 24,
  Lifetime: null,
};

export function normalizePlan(input) {
  const value = String(input || "").trim().toLowerCase();
  if (value === "lifetime") return "Lifetime";
  if (value === "pro" || value === "30days" || value === "30 days") return "Pro";
  if (value === "7days" || value === "7 days") return "7 Days";
  return "Free";
}

export function hasKeyStoreConfig() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    const error = new Error("License storage is not configured.");
    error.code = "KEY_STORE_NOT_CONFIGURED";
    throw error;
  }
  return { url, serviceRoleKey };
}

async function supabaseRequest(path, { method = "GET", body, prefer } = {}) {
  const { url, serviceRoleKey } = getSupabaseConfig();
  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    Accept: "application/json",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;

  const response = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!response.ok) {
    const error = new Error(`License storage request failed (${response.status}).`);
    error.code = "KEY_STORE_REQUEST_FAILED";
    error.supabaseCode = typeof data?.code === "string" ? data.code.slice(0, 80) : null;
    error.supabaseMessage = typeof data?.message === "string" ? data.message.slice(0, 200) : null;
    throw error;
  }
  return data;
}

const ORDER_FIELDS = {
  orderId: "order_id",
  planKey: "plan_key",
  plan: "plan",
  email: "email",
  status: "status",
  payAddress: "pay_address",
  payAmount: "pay_amount",
  payCurrency: "pay_currency",
  priceAmount: "price_amount",
  priceCurrency: "price_currency",
  checkoutTokenHash: "checkout_token_hash",
};

export async function saveOrder(paymentId, data) {
  const id = String(paymentId || "").trim();
  if (!id) throw new Error("Missing payment ID.");
  const row = { payment_id: id, updated_at: new Date().toISOString() };
  for (const [source, destination] of Object.entries(ORDER_FIELDS)) {
    if (Object.prototype.hasOwnProperty.call(data, source) && data[source] !== undefined) {
      row[destination] = data[source];
    }
  }
  return supabaseRequest(`${ORDER_TABLE}?on_conflict=payment_id`, {
    method: "POST",
    body: row,
    prefer: "resolution=merge-duplicates,return=minimal",
  });
}

export async function getOrder(paymentId) {
  const params = new URLSearchParams({
    select: "payment_id,order_id,plan_key,plan,email,status,pay_address,pay_amount,pay_currency,price_amount,price_currency,checkout_token_hash",
    payment_id: `eq.${String(paymentId || "").trim()}`,
    limit: "1",
  });
  const rows = await supabaseRequest(`${ORDER_TABLE}?${params.toString()}`);
  return Array.isArray(rows) ? rows[0] || null : null;
}

function mapLicense(row) {
  const expiresAtMs = row.expires_at ? Date.parse(row.expires_at) : 0;
  const now = Date.now();
  const lifetime = Boolean(row.is_lifetime);
  const timeLeftSeconds = lifetime ? -1 : Math.max(0, Math.floor((expiresAtMs - now) / 1000));
  return {
    valid: lifetime || timeLeftSeconds > 0,
    key: row.license_key,
    plan: row.plan,
    isLifetime: lifetime,
    expiresAt: Number.isFinite(expiresAtMs) ? expiresAtMs : null,
    timeLeftSeconds,
  };
}

export async function validateKey(input) {
  const key = String(input || "").trim().toUpperCase();
  if (!key) return { valid: false, reason: "missing_key" };
  const params = new URLSearchParams({
    select: "license_key,plan,is_lifetime,expires_at",
    license_key: `eq.${key}`,
    limit: "1",
  });
  const rows = await supabaseRequest(`${KEY_TABLE}?${params.toString()}`);
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return { valid: false, reason: "not_found" };
  const result = mapLicense(row);
  if (!result.valid) return { ...result, valid: false, reason: "expired", timeLeftSeconds: 0 };
  return result;
}

export function hashCheckoutToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

export function checkoutTokenMatches(storedHash, token) {
  if (!storedHash || !token) return false;
  const expected = Buffer.from(String(storedHash), "hex");
  const actual = Buffer.from(hashCheckoutToken(token), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// Random XXX-XXX-XXX, always containing both letters and numbers.
function newLicenseKey() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let value;
  do {
    value = Array.from({ length: 9 }, () => chars[crypto.randomInt(chars.length)]).join("");
  } while (!/[A-Z]/.test(value) || !/[0-9]/.test(value));
  return value.match(/.{3}/g).join("-");
}

export function hashLockrState(state) {
  return crypto.createHash("sha256").update(String(state || "")).digest("hex");
}

export async function countRecentLockrSessions(requestIpHash, since) {
  if (!requestIpHash) return 0;
  const params = new URLSearchParams({
    select: "id",
    request_ip_hash: `eq.${requestIpHash}`,
    created_at: `gte.${since}`,
    limit: "5",
  });
  const rows = await supabaseRequest(`${LOCKR_SESSION_TABLE}?${params.toString()}`);
  return Array.isArray(rows) ? rows.length : 0;
}

export async function createLockrSession({ stateHash, locale, requestIpHash, expiresAt }) {
  const rows = await supabaseRequest(LOCKR_SESSION_TABLE, {
    method: "POST",
    body: {
      state_hash: stateHash,
      locale,
      request_ip_hash: requestIpHash || null,
      status: "pending",
      expires_at: expiresAt,
    },
    prefer: "return=representation",
  });
  if (!Array.isArray(rows) || !rows[0]) throw new Error("Could not create the Lockr attempt.");
  return rows[0];
}

export async function attachLockrLink(stateHash, linkId, expiresAt) {
  const params = new URLSearchParams({ state_hash: `eq.${stateHash}`, status: "eq.pending" });
  const rows = await supabaseRequest(`${LOCKR_SESSION_TABLE}?${params.toString()}`, {
    method: "PATCH",
    body: { link_id: linkId, expires_at: expiresAt },
    prefer: "return=representation",
  });
  if (!Array.isArray(rows) || !rows[0]) throw new Error("Could not attach the Lockr link to its attempt.");
  return rows[0];
}

export async function getLockrSessionByStateHash(stateHash) {
  const params = new URLSearchParams({
    select: "id,state_hash,link_id,locale,status,expires_at",
    state_hash: `eq.${stateHash}`,
    limit: "1",
  });
  const rows = await supabaseRequest(`${LOCKR_SESSION_TABLE}?${params.toString()}`);
  return Array.isArray(rows) ? rows[0] || null : null;
}

export async function markLockrSessionCompleted(sessionId) {
  const params = new URLSearchParams({ id: `eq.${sessionId}`, status: "eq.pending" });
  const rows = await supabaseRequest(`${LOCKR_SESSION_TABLE}?${params.toString()}`, {
    method: "PATCH",
    body: { status: "completed", completed_at: new Date().toISOString() },
    prefer: "return=representation",
  });
  if (!Array.isArray(rows) || !rows[0]) throw new Error("Could not finalize the Lockr attempt.");
  return rows[0];
}

// One database update, so only one request can ever claim a completed link.
export async function consumeLockrSession(sessionId, stateHash) {
  const params = new URLSearchParams({ id: `eq.${sessionId}`, state_hash: `eq.${stateHash}`, status: "eq.completed" });
  const rows = await supabaseRequest(`${LOCKR_SESSION_TABLE}?${params.toString()}`, {
    method: "PATCH",
    body: { state_hash: `used:${sessionId}` },
    prefer: "return=representation",
  });
  return Array.isArray(rows) && rows.length === 1;
}

async function findLicenseByPayment(paymentId) {
  const params = new URLSearchParams({
    select: "license_key,plan,is_lifetime,expires_at,payment_id",
    payment_id: `eq.${String(paymentId)}`,
    limit: "1",
  });
  const rows = await supabaseRequest(`${KEY_TABLE}?${params.toString()}`);
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function findLicenseByLockrSession(sessionId) {
  const params = new URLSearchParams({
    select: "license_key,plan,is_lifetime,expires_at,lockr_session_id",
    lockr_session_id: `eq.${sessionId}`,
    limit: "1",
  });
  const rows = await supabaseRequest(`${KEY_TABLE}?${params.toString()}`);
  return Array.isArray(rows) ? rows[0] || null : null;
}

export async function getLockrFreeKeyBySession(sessionId) {
  const row = await findLicenseByLockrSession(sessionId);
  return row ? mapLicense(row) : null;
}

export async function getOrCreateLockrFreeKey(session) {
  if (!session?.id || !session?.link_id) throw new Error("Invalid Lockr session.");
  const existing = await findLicenseByLockrSession(session.id);
  if (existing) return mapLicense(existing);

  const plan = "Free";
  const expiresAt = new Date(Date.now() + PLAN_DURATION_HOURS.Free * 3600 * 1000).toISOString();
  const licenseKey = newLicenseKey();
  const inserted = await supabaseRequest(`${KEY_TABLE}?on_conflict=lockr_session_id`, {
    method: "POST",
    body: {
      license_key: licenseKey,
      payment_id: null,
      lockr_session_id: session.id,
      source: "lockr",
      plan,
      is_lifetime: false,
      created_at: new Date().toISOString(),
      expires_at: expiresAt,
    },
    prefer: "resolution=ignore-duplicates,return=representation",
  });
  if (Array.isArray(inserted) && inserted[0]) return mapLicense(inserted[0]);

  const concurrent = await findLicenseByLockrSession(session.id);
  if (concurrent) return mapLicense(concurrent);
  throw new Error("Could not issue the verified Lockr key.");
}

export async function getOrCreateOrderKey(paymentId) {
  const order = await getOrder(paymentId);
  if (!order || !["confirmed", "finished"].includes(String(order.status).toLowerCase())) {
    throw new Error("Cannot issue a key for an unpaid order.");
  }

  const existing = await findLicenseByPayment(paymentId);
  if (existing) return mapLicense(existing);

  const plan = normalizePlan(order.plan);
  const lifetime = plan === "Lifetime";
  const durationHours = PLAN_DURATION_HOURS[plan] ?? 24;
  const expiresAt = new Date(Date.now() + (lifetime ? 100 * 365 * 24 : durationHours) * 3600 * 1000).toISOString();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const licenseKey = newLicenseKey();
    const inserted = await supabaseRequest(`${KEY_TABLE}?on_conflict=payment_id`, {
      method: "POST",
      body: {
        license_key: licenseKey,
        payment_id: String(paymentId),
        source: "nowpayments",
        plan,
        is_lifetime: lifetime,
        created_at: new Date().toISOString(),
        expires_at: expiresAt,
      },
      prefer: "resolution=ignore-duplicates,return=representation",
    });

    if (Array.isArray(inserted) && inserted[0]) return mapLicense(inserted[0]);
    const concurrent = await findLicenseByPayment(paymentId);
    if (concurrent) return mapLicense(concurrent);
  }

  throw new Error("Could not issue a license key for the paid order.");
}
