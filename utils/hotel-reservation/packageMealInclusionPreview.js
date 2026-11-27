import { parseMealInclusionSnapshot } from "./mealInclusionDisplay";

/** Build a v1 JSON snapshot from package menus + meal-plan meal ids (setup/booking UI only). */
export function buildPackageMealInclusionSnapshot(pkg, mealPlanId, mealPlansWithMeals, mealsMaster) {
  if (!mealPlanId) return null;
  const plan = (mealPlansWithMeals || []).find((p) => String(p.id) === String(mealPlanId));
  const mealIds = plan?.mealIds || plan?.MealIds || [];
  if (!mealIds.length) return null;

  const menus = pkg?.mealMenus || pkg?.MealMenus || [];
  const master = mealsMaster || [];
  const items = mealIds.map((mealId) => {
    const m = master.find((x) => String(x.id) === String(mealId));
    const menu = menus.find((x) => String(x.mealId ?? x.MealId) === String(mealId));
    return {
      name: m?.name || menu?.mealName || menu?.MealName || `Meal ${mealId}`,
      menu: menu?.description ?? menu?.Description ?? null,
    };
  });

  return JSON.stringify({
    v: 1,
    meals: items.map((i) => ({ name: i.name, menu: i.menu || undefined })),
  });
}

/** Snapshot from package meal menu rows (stay package price preview, list view). */
export function buildMealInclusionSnapshotFromPackageMenus(pkg) {
  const menus = pkg?.mealMenus || pkg?.MealMenus || [];
  if (!menus.length) return null;
  const meals = [...menus]
    .sort((a, b) => (a.displayOrder ?? a.DisplayOrder ?? 0) - (b.displayOrder ?? b.DisplayOrder ?? 0))
    .map((m) => {
      const name = m.mealName || m.MealName || "";
      const menu = String(m.description ?? m.Description ?? "").trim();
      if (!name && !menu) return null;
      return { name: name || "Meal", menu: menu || undefined };
    })
    .filter(Boolean);
  if (!meals.length) return null;
  return JSON.stringify({ v: 1, meals });
}

export function mealInclusionFromQuoteLine(quote, lineIndex = 0) {
  const lines = quote?.lines || quote?.Lines || [];
  const line = lines[lineIndex];
  if (line?.mealInclusions || line?.MealInclusions) return line.mealInclusions || line.MealInclusions;
  return quote?.mealInclusions || quote?.MealInclusions || null;
}

export { parseMealInclusionSnapshot };