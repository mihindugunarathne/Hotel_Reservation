import cbassLogo from "../public/images/cbass.png";

export const Catelogue = "ApexFlowSobha";
export const ProjectNo = 1;

/** Fired on window after role permissions are saved, so the sidebar can reload them. */
export const PERMISSIONS_UPDATED_EVENT = "apexflow:permissions-updated";

/**
 * Shown when the company has no logo set on Administrator > Company.
 * Imported so Next emits it under /_next/static/media. Production IIS serves
 * that build output; a bare /images/... file in public is not reliably deployed.
 */
export const DEFAULT_COMPANY_LOGO = cbassLogo?.src || "/images/cbass.png";

export const fallbackToDefaultLogo = (e) => {
  const img = e.currentTarget;
  if (!img || img.dataset.logoFallback === "1") return;
  img.dataset.logoFallback = "1";
  img.src = DEFAULT_COMPANY_LOGO;
};

//========= projects ==========
// 1 - erp
// 2 - reservation

