import crypto from "crypto";

const globalStore = globalThis.__keyStore || { keys: new Map() };
globalThis.__keyStore = globalStore;

export function generateKey(plan = "Free", durationHours = 24) {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  const key = `KEY-${seg()}-${seg()}-${seg()}`;
  const now = Date.now();
  const expiresAt = plan === "Lifetime" ? now + 100 * 365 * 24 * 3600 * 1000 : now + durationHours * 3600 * 1000;
  const record = {
    key,
    plan,
    createdAt: now,
    expiresAt,
  };
  globalStore.keys.set(key, record);
  return record;
}

export function validateKey(key) {
  if (!key || typeof key !== "string") return { valid: false, reason: "missing_key" };
  const record = globalStore.keys.get(key.trim().toUpperCase());
  if (!record) return { valid: false, reason: "not_found" };
  if (Date.now() > record.expiresAt) return { valid: false, reason: "expired", record };
  return {
    valid: true,
    key: record.key,
    plan: record.plan,
    expiresAt: record.expiresAt,
    timeLeftSeconds: Math.max(0, Math.floor((record.expiresAt - Date.now()) / 1000)),
  };
}