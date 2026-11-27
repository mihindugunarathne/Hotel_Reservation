const value = (row, camel, pascal) => row?.[camel] ?? row?.[pascal];

// Never look up current package/master prices or inclusions for a booked stay.
export function roomMealSummary(line, booking) {
  const name = value(line, "mealPlanNameSnapshot", "MealPlanNameSnapshot");
  const inclusions = value(line, "mealInclusionsSnapshot", "MealInclusionsSnapshot");
  const hasOption = value(line, "stayPackageMealOptionId", "StayPackageMealOptionId") != null;
  const hasSnapshot = name != null || inclusions != null || hasOption;
  return {
    name: hasSnapshot ? (name || "Meal plan not recorded") : (value(booking, "mealPlanName", "MealPlanName") || "—"),
    inclusions: hasSnapshot ? inclusions : value(booking, "mealInclusionsSnapshot", "MealInclusionsSnapshot"),
    packageName: value(line, "packageNameSnapshot", "PackageNameSnapshot"),
    hasSnapshot,
    mealPlanId: value(line, "mealPlanId", "MealPlanId"),
  };
}

export function bookingMealSummary(lines, booking) {
  const meals = lines.map((line) => roomMealSummary(line, booking));
  if (!meals.some((meal) => meal.hasSnapshot)) {
    return {
      name: value(booking, "mealPlanName", "MealPlanName") || "—",
      inclusions: value(booking, "mealInclusionsSnapshot", "MealInclusionsSnapshot"),
      mixed: false,
    };
  }
  const distinct = new Set(meals.map((meal) => JSON.stringify([
    meal.mealPlanId ?? null, meal.name, meal.inclusions ?? "",
  ])));
  const mixed = distinct.size > 1;
  return {
    name: mixed ? "Mixed meal plans — see rooms" : meals[0].name,
    inclusions: mixed ? null : meals[0].inclusions,
    mixed,
  };
}
