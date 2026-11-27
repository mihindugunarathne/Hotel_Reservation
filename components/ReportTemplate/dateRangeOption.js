const META_NAME = "apexflow-date-range";
const META_RE = /<meta\s+[^>]*name=["']apexflow-date-range["'][^>]*>/i;

/** True when the template allows a From / To period instead of a single closing date. */
export const parseDateRangeEnabled = (html) => {
  if (!html) return false;
  const tag = html.match(META_RE)?.[0] || "";
  return /content=["']enabled["']/i.test(tag);
};

export const applyDateRangeEnabled = (html, enabled) => {
  if (!html) return html;
  const metaTag = `<meta name="${META_NAME}" content="${enabled ? "enabled" : "disabled"}" />`;
  if (META_RE.test(html)) return html.replace(META_RE, metaTag);
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head([^>]*)>/i, `<head$1>\n  ${metaTag}`);
  return `${metaTag}\n${html}`;
};
