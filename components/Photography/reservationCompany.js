import BASE_URL from "Base/api";
import { createAuthHeaders } from "@/components/utils/apiHelpers";
import { DEFAULT_COMPANY_LOGO } from "Base/catelogue";
import {
  fetchAppCompanyLogo,
  fetchDefaultCompany,
} from "@/components/utils/fetchDefaultCompany";

/** Fallback branding when a reservation has no company selected. Prefer master "Default" company. */
export const DEFAULT_RESERVATION_COMPANY = {
  id: null,
  name: "Default",
  contactPerson: "",
  contactNumber: "",
  email: "",
  description: "",
  logoUrl: DEFAULT_COMPANY_LOGO,
};

let cachedDefaultCompanyPromise = null;
let cachedAppLogoPromise = null;

function warehouseIdFromStorage() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("warehouse");
}

function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] != null && obj[k] !== "") return obj[k];
  }
  return undefined;
}

export function isDefaultReservationCompany(company) {
  if (!company) return true;
  if (company.id == null || company.id === "") return true;
  const name = String(company.name || "").trim().toLowerCase();
  const code = String(company.code || "").trim().toLowerCase();
  return name === "default" || code === "001" || code === "default";
}

/** Same logo source as the dashboard sidebar (warehouse → Default company → cbass.png). */
export async function fetchSidebarCompanyLogo() {
  if (!cachedAppLogoPromise) {
    cachedAppLogoPromise = fetchAppCompanyLogo(warehouseIdFromStorage()).catch(
      () => DEFAULT_COMPANY_LOGO
    );
  }
  return cachedAppLogoPromise;
}

/**
 * Sidebar logo only for Default / empty selection.
 * Other companies keep their own logo/letterhead (or none) so print branding actually changes.
 */
async function withLogoFallback(company) {
  if (!company) {
    return {
      ...DEFAULT_RESERVATION_COMPANY,
      logoUrl: await fetchSidebarCompanyLogo(),
    };
  }
  if (company.logoUrl) return company;
  if (isDefaultReservationCompany(company)) {
    return {
      ...company,
      logoUrl: await fetchSidebarCompanyLogo(),
    };
  }
  return company;
}

async function loadDefaultCompanyBranding() {
  if (!cachedDefaultCompanyPromise) {
    cachedDefaultCompanyPromise = (async () => {
      try {
        const [company, sidebarLogo] = await Promise.all([
          fetchDefaultCompany(),
          fetchSidebarCompanyLogo(),
        ]);
        if (!company) {
          return { ...DEFAULT_RESERVATION_COMPANY, logoUrl: sidebarLogo };
        }
        return {
          id: company.id,
          name: company.name || "Default",
          code: company.code || "001",
          contactPerson: company.contactPerson || "",
          contactNumber: company.contactNumber || "",
          email: company.email || "",
          description: company.description || "",
          logoUrl: company.logoUrl || sidebarLogo || DEFAULT_COMPANY_LOGO,
        };
      } catch {
        return {
          ...DEFAULT_RESERVATION_COMPANY,
          logoUrl: await fetchSidebarCompanyLogo(),
        };
      }
    })();
  }
  return cachedDefaultCompanyPromise;
}

/**
 * Normalize company API / list shapes into a consistent branding object.
 * Logo preference: company logo → letterhead (print image) → empty.
 * @param {object|null|undefined} raw
 */
export function normalizeReservationCompany(raw) {
  if (!raw) return null;
  const logoUrl =
    pick(raw, "companyLogo", "CompanyLogo", "logoUrl", "LogoUrl", "logo", "Logo") ||
    pick(raw, "letterHeadImage", "LetterHeadImage") ||
    "";
  return {
    id: pick(raw, "id", "Id") ?? null,
    name: pick(raw, "name", "Name") || "",
    code: pick(raw, "code", "Code") || "",
    contactPerson: pick(raw, "contactPerson", "ContactPerson") || "",
    contactNumber: pick(raw, "contactNumber", "ContactNumber") || "",
    email: pick(raw, "email", "Email", "emailAddress", "EmailAddress") || "",
    description: pick(raw, "description", "Description") || "",
    logoUrl: typeof logoUrl === "string" ? logoUrl.trim() : "",
  };
}

export function resolveReservationCompany(raw) {
  return normalizeReservationCompany(raw) || { ...DEFAULT_RESERVATION_COMPANY };
}

/**
 * Fetch a company by id (GetCompanyById). Returns normalized company or null.
 * @param {string|number|null|undefined} rawCompanyId
 */
export async function fetchReservationCompanyById(rawCompanyId) {
  if (rawCompanyId === "" || rawCompanyId == null) return null;
  const id = Number(rawCompanyId);
  if (Number.isNaN(id)) return null;
  try {
    const res = await fetch(
      `${BASE_URL}/Company/GetCompanyById?id=${encodeURIComponent(id)}`,
      {
        method: "POST",
        headers: createAuthHeaders(),
        body: JSON.stringify({ id }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return normalizeReservationCompany(data?.result ?? data?.Result);
  } catch {
    return null;
  }
}

/**
 * Resolve branding for a reservation: use reservation.companyId when present.
 * @param {object|null|undefined} reservation
 */
export async function fetchCompanyForReservation(reservation) {
  const companyId = pick(reservation, "companyId", "CompanyId");
  if (companyId != null && companyId !== "") {
    const company = await fetchReservationCompanyById(companyId);
    if (company) return withLogoFallback(company);
  }
  return loadDefaultCompanyBranding();
}

/**
 * Resolve branding from a payment / quotation that may carry companyId or reservationId.
 * @param {{ companyId?: any, CompanyId?: any, reservationId?: any, ReservationId?: any }} source
 */
export async function fetchCompanyForDocumentSource(source) {
  const companyId = pick(source, "companyId", "CompanyId");
  if (companyId != null && companyId !== "") {
    const company = await fetchReservationCompanyById(companyId);
    if (company) return withLogoFallback(company);
  }

  const reservationId = pick(source, "reservationId", "ReservationId");
  if (reservationId != null && reservationId !== "") {
    try {
      const res = await fetch(
        `${BASE_URL}/PhotographyReservation/GetReservationById?id=${encodeURIComponent(reservationId)}`,
        { headers: createAuthHeaders() }
      );
      if (res.ok) {
        const data = await res.json();
        const reservation = data?.result ?? data?.Result;
        return fetchCompanyForReservation(reservation);
      }
    } catch {
      // fall through
    }
  }

  return loadDefaultCompanyBranding();
}

/** HTML lines for the print FROM block. */
export function companyFromBlockHtml(company) {
  const c = company?.name
    ? {
        name: company.name,
        contactNumber: company.contactNumber || "",
        email: company.email || "",
        contactPerson: company.contactPerson || "",
        description: company.description || "",
      }
    : resolveReservationCompany(company);
  const lines = [
    `<div class="line strong">${escapeHtml(c.name || DEFAULT_RESERVATION_COMPANY.name)}</div>`,
  ];
  if (c.contactNumber) {
    lines.push(`<div class="line">Phone number: ${escapeHtml(c.contactNumber)}</div>`);
  }
  if (c.email) {
    lines.push(`<div class="line">Email: ${escapeHtml(c.email)}</div>`);
  }
  if (c.contactPerson) {
    lines.push(`<div class="line">Contact: ${escapeHtml(c.contactPerson)}</div>`);
  }
  if (c.description) {
    lines.push(`<div class="line">${escapeHtml(c.description)}</div>`);
  }
  return lines.join("\n        ");
}

export function companyThankYouText(company) {
  const name =
    company?.name ||
    resolveReservationCompany(company).name ||
    DEFAULT_RESERVATION_COMPANY.name;
  return `Thank you for choosing ${name}.`;
}

export function companyLogoUrl(company) {
  if (company?.logoUrl) return company.logoUrl;
  const normalized = normalizeReservationCompany(company);
  if (normalized?.logoUrl) return normalized.logoUrl;
  if (isDefaultReservationCompany(normalized || company)) {
    return DEFAULT_COMPANY_LOGO;
  }
  return "";
}

/**
 * Resolve company branding from an id, optionally using an already-loaded companies list.
 * @param {string|number|null|undefined} rawCompanyId
 * @param {object[]} [companies]
 */
export async function resolveCompanyBranding(rawCompanyId, companies = []) {
  if (rawCompanyId === "" || rawCompanyId == null) {
    return loadDefaultCompanyBranding();
  }
  const id = String(rawCompanyId);
  const fromList = (Array.isArray(companies) ? companies : [])
    .map(normalizeReservationCompany)
    .find((c) => c && String(c.id) === id);

  const detailed = await fetchReservationCompanyById(rawCompanyId);
  if (detailed || fromList?.name) {
    const merged = {
      ...(fromList || {}),
      ...(detailed || {}),
      logoUrl: detailed?.logoUrl || fromList?.logoUrl || "",
      name: detailed?.name || fromList?.name || "",
      code: detailed?.code || fromList?.code || "",
      description: detailed?.description || fromList?.description || "",
      contactNumber: detailed?.contactNumber || fromList?.contactNumber || "",
      contactPerson: detailed?.contactPerson || fromList?.contactPerson || "",
      email: detailed?.email || fromList?.email || "",
      id: detailed?.id ?? fromList?.id ?? rawCompanyId,
    };
    return withLogoFallback(merged);
  }
  return loadDefaultCompanyBranding();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
