/** Shared helpers for reservation ↔ quotation package membership. */

export function emptyPackageLine() {
  return {
    categoryId: "",
    categoryName: "",
    packageId: "",
    packageVariantId: "",
    packageName: "",
    unitPrice: 0,
    qty: 1,
    confirmationStatus: 1,
    confirmationStatusName: "Pending",
    rejectRemark: "",
    isDelivered: false,
    deliveredOn: null,
    isDraft: true,
    items: [],
  };
}

/** Pending=1, Confirmed=2, Rejected=3 */
export function packageConfirmationKey(line) {
  const n = Number(line?.confirmationStatus);
  if (n === 2 || n === 3) return n === 2 ? "confirmed" : "rejected";
  const name = String(line?.confirmationStatusName || "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();
  if (name === "confirmed" || name === "approved") return "confirmed";
  if (name === "rejected") return "rejected";
  return "pending";
}

export function isPackageConfirmationLocked(line) {
  const key = packageConfirmationKey(line);
  return key === "confirmed" || key === "rejected" || !!line?.isDelivered;
}

export function normalizePackageLine(raw) {
  if (!raw) return emptyPackageLine();
  const packageId = Number(raw.packageId ?? raw.PackageId) || "";
  const qty = Number(raw.qty ?? raw.Qty) || 1;
  const unitPrice = Number(raw.unitPrice ?? raw.UnitPrice) || 0;
  const itemsRaw = raw.items || raw.Items || [];
  const rawCategoryId = raw.categoryId ?? raw.CategoryId;
  const confirmationStatus = Number(
    raw.confirmationStatus ?? raw.ConfirmationStatus ?? 1
  ) || 1;
  return {
    id: raw.id ?? raw.Id,
    categoryId: rawCategoryId ? Number(rawCategoryId) : "",
    categoryName: raw.categoryName ?? raw.CategoryName ?? "",
    packageId,
    packageVariantId: raw.packageVariantId ?? raw.PackageVariantId ?? "",
    packageName: raw.packageName ?? raw.PackageName ?? "",
    unitPrice,
    qty: qty > 0 ? qty : 1,
    confirmationStatus,
    confirmationStatusName:
      raw.confirmationStatusName ??
      raw.ConfirmationStatusName ??
      (confirmationStatus === 2 ? "Confirmed" : confirmationStatus === 3 ? "Rejected" : "Pending"),
    rejectRemark: raw.rejectRemark ?? raw.RejectRemark ?? "",
    isDelivered: !!(raw.isDelivered ?? raw.IsDelivered),
    deliveredOn: raw.deliveredOn ?? raw.DeliveredOn ?? null,
    isDraft: false,
    items: (Array.isArray(itemsRaw) ? itemsRaw : []).map((item, i) => ({
      packageItemId: item.packageItemId ?? item.PackageItemId ?? null,
      lineText: item.lineText ?? item.LineText ?? "",
      displayOrder: item.displayOrder ?? item.DisplayOrder ?? i + 1,
      isIncluded: item.isIncluded ?? item.IsIncluded ?? true,
      isNew: !!(item.isNew),
    })),
  };
}

export function linesToSyncPayload(lines) {
  const seen = new Set();
  const packages = [];
  for (const line of lines || []) {
    if (line?.isDraft) continue;
    const packageId = Number(line.packageId);
    if (!packageId || seen.has(packageId)) continue;
    seen.add(packageId);
    packages.push({
      packageId,
      packageVariantId: line.packageVariantId ? Number(line.packageVariantId) : null,
      packageName: line.packageName || "",
      unitPrice: Number(line.unitPrice) || 0,
      qty: Math.max(1, Number(line.qty) || 1),
      isDelivered: line.isDelivered === true ? true : line.isDelivered === false ? false : undefined,
      items: (line.items || []).map((item, i) => ({
        packageItemId: item.packageItemId ?? null,
        lineText: item.lineText || "",
        displayOrder: item.displayOrder || i + 1,
        isIncluded: item.isIncluded !== false,
      })),
    });
  }
  return packages;
}

export function hydrateCategoryIds(lines, catalogPackages) {
  if (!catalogPackages?.length) return lines;
  let changed = false;
  const next = lines.map((l) => {
    if (!l.packageId) return l;
    const pkg = catalogPackages.find(
      (p) => Number(p.id ?? p.Id) === Number(l.packageId)
    );
    if (!pkg) return l;
    const catId = pkg.categoryId ?? pkg.CategoryId;
    const catName = pkg.categoryName || pkg.CategoryName || l.categoryName || "";
    if (!catId) return l;
    const nextCatId = Number(catId);
    if (Number(l.categoryId) === nextCatId && (l.categoryName || "") === (catName || "")) {
      return l;
    }
    changed = true;
    return { ...l, categoryId: nextCatId, categoryName: catName };
  });
  return changed ? next : lines;
}

/**
 * Quotation header lock (Converted only for membership sync).
 * Per-package lock uses confirmationStatus (Confirmed/Rejected).
 */
export function isQuotationLockedStatus(status) {
  const key = String(status || "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();
  if (key === "converted") return true;
  const n = Number(status);
  return n === 5; // Converted
}
