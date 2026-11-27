import BASE_URL from "Base/api";
import { createAuthHeaders } from "@/components/utils/apiHelpers";
import { DEFAULT_COMPANY_LOGO } from "Base/catelogue";

function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] != null && obj[k] !== "") return obj[k];
  }
  return undefined;
}

function isDefaultCompany(company) {
  const name = String(pick(company, "name", "Name") || "").trim().toLowerCase();
  const code = String(pick(company, "code", "Code") || "").trim().toLowerCase();
  return name === "default" || code === "001" || code === "default";
}

function normalizeLogo(company) {
  if (!company) return "";
  const logo =
    pick(company, "companyLogo", "CompanyLogo", "logoUrl", "LogoUrl", "logo", "Logo") ||
    pick(company, "letterHeadImage", "LetterHeadImage") ||
    "";
  return typeof logo === "string" ? logo.trim() : "";
}

/**
 * Loads the master "Default" company (name Default / code 001) for app branding.
 * @returns {Promise<{ id: any, name: string, code: string, logoUrl: string, contactNumber: string, contactPerson: string, description: string, email: string }|null>}
 */
export async function fetchDefaultCompany() {
  try {
    const res = await fetch(`${BASE_URL}/Company/GetAllCompanies`, {
      method: "GET",
      headers: createAuthHeaders(),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const list = Array.isArray(data?.result)
      ? data.result
      : Array.isArray(data?.Result)
        ? data.Result
        : Array.isArray(data)
          ? data
          : [];
    const company = list.find(isDefaultCompany) || null;
    if (!company) return null;
    return {
      id: pick(company, "id", "Id") ?? null,
      name: pick(company, "name", "Name") || "Default",
      code: pick(company, "code", "Code") || "001",
      logoUrl: normalizeLogo(company),
      contactNumber: pick(company, "contactNumber", "ContactNumber") || "",
      contactPerson: pick(company, "contactPerson", "ContactPerson") || "",
      description: pick(company, "description", "Description") || "",
      email: pick(company, "email", "Email") || "",
    };
  } catch {
    return null;
  }
}

/**
 * Prefer warehouse company logo, then Default company logo, then static fallback.
 * @param {string|null|undefined} warehouseId
 * @returns {Promise<string>}
 */
export async function fetchAppCompanyLogo(warehouseId) {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (warehouseId && token) {
    try {
      const response = await fetch(
        `${BASE_URL}/Company/GetCompanyLogoByWarehouseId?warehouseId=${warehouseId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        const url = data?.logoUrl || data?.LogoUrl || "";
        if (url) return url;
      }
    } catch {
      // fall through to Default company
    }
  }

  const defaultCompany = await fetchDefaultCompany();
  if (defaultCompany?.logoUrl) return defaultCompany.logoUrl;
  return DEFAULT_COMPANY_LOGO;
}
