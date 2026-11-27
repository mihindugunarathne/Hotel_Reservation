/** Display label for accommodation unit pickers: "Pool Villa · Villa" */
export function formatAccommodationUnitOption(unit) {
  if (!unit) return "";
  const name = unit.name || unit.Name || "";
  const typeName = unit.propertyTypeName || unit.PropertyTypeName || "";
  if (typeName) return `${name} · ${typeName}`;
  return name;
}

export function formatAccommodationUnitTableCell(unitName, typeName) {
  if (!unitName) return "Unassigned";
  if (typeName) return `${unitName} · ${typeName}`;
  return unitName;
}