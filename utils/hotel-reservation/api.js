/** Matches ApexflowERP ResponseStatus.SUCCESS (200) and legacy status codes. */
export function apiOk(d) {
  return (
    d?.statusCode === 200 ||
    d?.statusCode === 1 ||
    d?.StatusCode === 200 ||
    d?.StatusCode === 1 ||
    d?.statusCode === "SUCCESS"
  );
}

export function pick(o, ...keys) {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null) return o[k];
  return undefined;
}

export function money(n) {
  if (n == null || n === "") return "—";
  return Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function clientRef() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}