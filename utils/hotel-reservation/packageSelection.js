import { money } from "./api";
import { STAY_PACKAGE_CHARGING, STAY_PACKAGE_CHARGING_LABEL, STAY_PACKAGE_SCOPE, stayPackagePriceLabel } from "./constants";
import { formatFixedSlotUsage } from "./fixedSlot";

const CHARGING_WORDS = new Set(["nightly", "hourly", "fixed time slot", "daily", "fixed slot"]);

function clock(value) {
  return String(value || "").slice(0, 5);
}

export function activeMealOptions(pkg) {
  return (pkg?.mealOptions || []).filter((option) => option.isActive !== false);
}

export function selectedMealOption(pkg, optionId) {
  const options = activeMealOptions(pkg);
  return options.find((option) => String(option.id) === String(optionId))
    || (!optionId && options.length === 1 ? options[0] : null);
}

/** Empty value = all units / property-level selection */
export const BOOKING_ALL_UNITS_VALUE = "";

export function bookingScopeOptionsForUnit(unitId) {
  if (unitId) {
    return [
      { value: STAY_PACKAGE_SCOPE.IndividualRoom, label: "Individual rooms" },
      { value: STAY_PACKAGE_SCOPE.WholeUnit, label: "Entire unit" },
    ];
  }
  return [
    { value: STAY_PACKAGE_SCOPE.IndividualRoom, label: "Individual rooms" },
    { value: STAY_PACKAGE_SCOPE.WholeProperty, label: "Entire property" },
  ];
}

export function isBookingScopeValidForUnit(scope, unitId) {
  const s = Number(scope);
  if (unitId) {
    return s === STAY_PACKAGE_SCOPE.IndividualRoom || s === STAY_PACKAGE_SCOPE.WholeUnit;
  }
  return s === STAY_PACKAGE_SCOPE.IndividualRoom || s === STAY_PACKAGE_SCOPE.WholeProperty;
}

export function inventoryKeyFromLineFields({ AccommodationUnitId, BookingScope, RoomTypeId }) {
  const scope = Number(BookingScope);
  const unitId = AccommodationUnitId ? String(AccommodationUnitId) : "";
  if (scope === STAY_PACKAGE_SCOPE.WholeProperty) return "whole";
  if (scope === STAY_PACKAGE_SCOPE.WholeUnit && unitId) return `unit:${unitId}`;
  if (scope === STAY_PACKAGE_SCOPE.IndividualRoom && RoomTypeId) {
    return unitId ? `u${unitId}:room:${RoomTypeId}` : `room:${RoomTypeId}`;
  }
  return "";
}

export function parseLegacyInventoryKey(key, fallbackRoomTypeId = "") {
  if (!key) {
    return {
      AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
      BookingScope: "",
      RoomTypeId: fallbackRoomTypeId ? String(fallbackRoomTypeId) : "",
    };
  }
  if (key === "whole") {
    return {
      AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
      BookingScope: String(STAY_PACKAGE_SCOPE.WholeProperty),
      RoomTypeId: "",
    };
  }
  if (key.startsWith("unit:")) {
    return {
      AccommodationUnitId: key.slice(5),
      BookingScope: String(STAY_PACKAGE_SCOPE.WholeUnit),
      RoomTypeId: "",
    };
  }
  const match = /^u(\d+):room:(\d+)$/.exec(key);
  if (match) {
    return {
      AccommodationUnitId: match[1],
      BookingScope: String(STAY_PACKAGE_SCOPE.IndividualRoom),
      RoomTypeId: match[2],
    };
  }
  if (key.startsWith("room:")) {
    return {
      AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
      BookingScope: String(STAY_PACKAGE_SCOPE.IndividualRoom),
      RoomTypeId: key.slice(5),
    };
  }
  return {
    AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
    BookingScope: "",
    RoomTypeId: fallbackRoomTypeId ? String(fallbackRoomTypeId) : "",
  };
}

export function lineSelectionFromPackage(pkg) {
  if (!pkg) {
    return {
      AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
      BookingScope: "",
      RoomTypeId: "",
    };
  }
  const scope = Number(pkg.inventoryScope);
  if (scope === STAY_PACKAGE_SCOPE.WholeProperty) {
    return {
      AccommodationUnitId: BOOKING_ALL_UNITS_VALUE,
      BookingScope: String(STAY_PACKAGE_SCOPE.WholeProperty),
      RoomTypeId: "",
    };
  }
  if (scope === STAY_PACKAGE_SCOPE.WholeUnit) {
    return {
      AccommodationUnitId: pkg.accommodationUnitId ? String(pkg.accommodationUnitId) : BOOKING_ALL_UNITS_VALUE,
      BookingScope: String(STAY_PACKAGE_SCOPE.WholeUnit),
      RoomTypeId: "",
    };
  }
  return {
    AccommodationUnitId: pkg.accommodationUnitId ? String(pkg.accommodationUnitId) : BOOKING_ALL_UNITS_VALUE,
    BookingScope: String(STAY_PACKAGE_SCOPE.IndividualRoom),
    RoomTypeId: pkg.roomTypeId ? String(pkg.roomTypeId) : "",
  };
}

export function resolveLineInventoryFields(line, linePackage) {
  const hasStored = line.BookingScope !== undefined && line.BookingScope !== "";
  if (hasStored) {
    return {
      AccommodationUnitId: line.AccommodationUnitId ?? BOOKING_ALL_UNITS_VALUE,
      BookingScope: String(line.BookingScope),
      RoomTypeId: line.RoomTypeId ? String(line.RoomTypeId) : "",
    };
  }
  if (linePackage) return lineSelectionFromPackage(linePackage);
  if (line.InventorySelection) return parseLegacyInventoryKey(line.InventorySelection, line.RoomTypeId);
  if (line.RoomTypeId) {
    return {
      AccommodationUnitId: line.AccommodationUnitId ?? BOOKING_ALL_UNITS_VALUE,
      BookingScope: String(STAY_PACKAGE_SCOPE.IndividualRoom),
      RoomTypeId: String(line.RoomTypeId),
    };
  }
  return {
    AccommodationUnitId: line.AccommodationUnitId ?? BOOKING_ALL_UNITS_VALUE,
    BookingScope: "",
    RoomTypeId: "",
  };
}

export function roomTypeChoicesForLine(packages, unitId) {
  const choices = new Map();
  packages.forEach((p) => {
    if (Number(p.inventoryScope) !== STAY_PACKAGE_SCOPE.IndividualRoom || !p.roomTypeId) return;
    const key = packageInventoryKey(p);
    const expected = inventoryKeyFromLineFields({
      AccommodationUnitId: unitId ? String(unitId) : BOOKING_ALL_UNITS_VALUE,
      BookingScope: String(STAY_PACKAGE_SCOPE.IndividualRoom),
      RoomTypeId: String(p.roomTypeId),
    });
    if (key !== expected) return;
    choices.set(String(p.roomTypeId), p.roomTypeName || `Room type ${p.roomTypeId}`);
  });
  return choices;
}

export function packageInventoryKey(pkg) {
  if (!pkg) return "";
  const scope = Number(pkg.inventoryScope);
  if (scope === 2) return "whole";
  if (scope === 3) return `unit:${pkg.accommodationUnitId}`;
  const unit = pkg.accommodationUnitId ? `u${pkg.accommodationUnitId}:` : "";
  return `${unit}room:${pkg.roomTypeId}`;
}

export function packageDisplayName(pkg) {
  const raw = String(pkg?.name || "Stay package").trim();
  const parts = raw.split(/\s*[-·]\s*/).map((part) => part.trim()).filter(Boolean);
  const optionMealNames = new Set(
    activeMealOptions(pkg).map((o) => String(o.mealPlanName || "").toLowerCase()).filter(Boolean),
  );

  const kept = [];
  for (const part of parts) {
    const low = part.toLowerCase();
    if (/^rate\s+\d+$/i.test(part)) continue;
    if (CHARGING_WORDS.has(low)) continue;
    if (optionMealNames.has(low)) continue;
    if (optionMealNames.size > 0 && /\b(board|breakfast|only)\b/i.test(part)) continue;
    kept.push(part);
  }

  const unique = kept.filter((part, index) => kept.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === index);
  if (unique.length) return unique[0];

  const fallback = parts.filter((part) => !/^rate\s+\d+$/i.test(part));
  return fallback[0] || raw;
}

export function packageMealLabel(pkg) {
  const names = activeMealOptions(pkg).map((o) => o.mealPlanName).filter(Boolean);
  if (names.length) return names.join(" / ");
  return "No meal option";
}

/** Dropdown label: package name, meal plan, and charging type. */
export function packageDropdownLabel(pkg) {
  if (!pkg) return "";
  const name = packageDisplayName(pkg);
  const meal = packageMealLabel(pkg);
  const charging = STAY_PACKAGE_CHARGING_LABEL[Number(pkg.chargingType)] || "Package";
  return `${name} - ${meal} - ${charging}`;
}

/** Touch / compact picker: package identity + charging (meal is a separate field). */
export function packageCompactLabel(pkg) {
  if (!pkg) return "";
  const name = packageDisplayName(pkg);
  const charging = STAY_PACKAGE_CHARGING_LABEL[Number(pkg.chargingType)] || "Package";
  return `${name} - ${charging}`;
}

export function packageScheduleLabel(pkg) {
  if (!pkg) return "";
  const charging = Number(pkg.chargingType);
  if (charging === STAY_PACKAGE_CHARGING.FixedTimeSlot) {
    return pkg.slotUsageLabel || formatFixedSlotUsage(pkg.slotStart, pkg.slotEnd, pkg.slotEndsNextDay);
  }
  if (charging === STAY_PACKAGE_CHARGING.Nightly) {
    return `${clock(pkg.checkInTime)}–${clock(pkg.checkOutTime)}`;
  }
  if (charging === STAY_PACKAGE_CHARGING.Hourly) {
    return `Flexible start · min ${pkg.minimumHours || 1}h`;
  }
  return "";
}

export function packagePriceLine(pkg, optionId) {
  if (!pkg) return "";
  const option = selectedMealOption(pkg, optionId);
  if (option) {
    const unit = option.priceUnitLabel || stayPackagePriceLabel(pkg);
    return `${money(option.unitPrice)} ${unit}`.trim();
  }
  const amount = pkg.packagePrice ?? pkg.hourlyRate ?? pkg.nightlyRate;
  if (amount == null || amount === "") return stayPackagePriceLabel(pkg);
  return `${money(amount)} ${pkg.priceBasis || stayPackagePriceLabel(pkg)}`.trim();
}

/** Package identity only — meal options are selected separately. */
export function packageMealSelections(lines, packages, fallbackPackage, wholeOptionId, useSnapshots = false) {
  return lines.map((line) => {
    const pkg = packages.find((p) => String(p.id) === String(line.StayPackageId)) || fallbackPackage;
    const option = selectedMealOption(pkg, Number(pkg?.inventoryScope) === 2
      ? wholeOptionId || line.StayPackageMealOptionId
      : line.StayPackageMealOptionId);
    const snapshot = useSnapshots && line.MealPlanNameSnapshot;
    return {
      name: snapshot || option?.mealPlanName || "Select meal option",
      mealPlanId: option?.mealPlanId || null,
      selected: Boolean(snapshot || option),
    };
  });
}