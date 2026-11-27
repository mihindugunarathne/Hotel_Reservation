/**
 * Normalize phone input for validation: trim and strip common formatting only.
 */
export function normalizeContactPhoneInput(value) {
  return String(value ?? "")
    .trim()
    .replace(/[\s\-.()]/g, "");
}

/**
 * Restrict typing to digits and common phone punctuation.
 * Allows local (077…) and international (+94…) formats; blocks letters like "abc".
 */
export function sanitizeContactPhoneInput(value) {
  let s = String(value ?? "").replace(/[^\d+\s\-().]/g, "");
  const startsWithPlus = s.startsWith("+");
  s = s.replace(/\+/g, "");
  if (startsWithPlus) s = `+${s}`;
  return s;
}

/** Sri Lankan local: exactly 10 digits starting with 0 (e.g. 0771234567). */
const SL_LOCAL = /^0\d{9}$/;

/** Sri Lankan international: +94 + 9-digit national number without leading 0. */
const SL_INTERNATIONAL = /^\+94\d{9}$/;

/** Other international E.164 (not +94): + then 7–15 digits total after +. */
const OTHER_INTERNATIONAL = /^\+[1-9]\d{6,14}$/;

export const CONTACT_PHONE_ERROR =
  "Sri Lankan numbers need 10 digits (e.g. 0771234567). International: +94771234567 or another +country code";

export const CONTACT_PHONE_PLACEHOLDER = "e.g. 0771234567 or +94771234567";

/**
 * @param {string} [value] — empty / whitespace-only counts as valid (optional fields)
 */
export function isValidContactPhone(value) {
  const n = normalizeContactPhoneInput(value);
  if (!n) return true;

  // Local Sri Lankan (starts with 0) — must be exactly 10 digits.
  if (n.startsWith("0")) return SL_LOCAL.test(n);

  // Sri Lankan with country code.
  if (n.startsWith("+94")) return SL_INTERNATIONAL.test(n);

  // Digits without + that look like SL national without leading 0 → reject; ask for 10-digit local.
  if (/^\d+$/.test(n)) {
    // Allow bare 94XXXXXXXXX (11 digits) as SL international without +.
    if (n.startsWith("94") && n.length === 11) return true;
    // Otherwise require full 10-digit local form.
    return SL_LOCAL.test(n);
  }

  // Other +country numbers.
  if (n.startsWith("+")) return OTHER_INTERNATIONAL.test(n) && !n.startsWith("+94");

  return false;
}
