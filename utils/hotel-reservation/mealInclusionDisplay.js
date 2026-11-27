/** Parse booking/quote meal inclusion snapshots (v1 JSON or legacy plain text). */
export function parseMealInclusionSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "string") return null;
  const trimmed = snapshot.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("{")) {
    const segment = trimmed.includes(":") ? trimmed.split(":").slice(1).join(":").trim() : trimmed;
    const names = segment.split(",").map((s) => s.trim()).filter(Boolean);
    if (!names.length) return null;
    return names.map((name) => ({ name, menu: null }));
  }
  try {
    const data = JSON.parse(trimmed);
    const meals = data?.meals;
    if (!Array.isArray(meals) || !meals.length) return null;
    return meals
      .map((m) => ({
        name: m?.name || m?.Name || "",
        menu: m?.menu ?? m?.Menu ?? null,
      }))
      .filter((m) => m.name);
  } catch {
    return null;
  }
}

export function hasIncludedMeals(snapshot) {
  const items = parseMealInclusionSnapshot(snapshot);
  return Boolean(items?.length);
}