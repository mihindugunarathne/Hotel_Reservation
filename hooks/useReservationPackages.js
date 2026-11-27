import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import BASE_URL from "Base/api";
import {
  emptyPackageLine,
  hydrateCategoryIds,
  isPackageConfirmationLocked,
  linesToSyncPayload,
  normalizePackageLine,
} from "@/utils/photography/reservationPackageUtils";

function authHeaders() {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

async function readApiJson(res) {
  const text = await res.text();
  if (!text || !String(text).trim()) {
    const err = new Error(
      res.ok
        ? "Empty response from server"
        : `Package API error (${res.status}). Ensure the backend is running with the latest package endpoints.`
    );
    err.status = res.status;
    throw err;
  }
  try {
    return JSON.parse(text);
  } catch {
    const err = new Error(
      `Invalid response from package API (${res.status}). Ensure the backend is running with the latest package endpoints.`
    );
    err.status = res.status;
    throw err;
  }
}

/**
 * Shared reservation package membership hook.
 * Loads / persists PhotographyReservationPackage and surfaces linked quotation lock state.
 */
export default function useReservationPackages({
  reservationId,
  enabled = true,
  onChanged,
  autoLoad = true,
} = {}) {
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isQuotationLocked, setIsQuotationLocked] = useState(false);
  const [quotationMeta, setQuotationMeta] = useState(null);
  const [quotationPackageIds, setQuotationPackageIds] = useState([]);
  const [removeIndex, setRemoveIndex] = useState(null);
  const [totals, setTotals] = useState({
    packageTotal: 0,
    quotationNetTotal: 0,
    balanceDue: 0,
  });
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  const reload = useCallback(async ({ silent = false } = {}) => {
    if (!reservationId || !enabled) {
      setLines([]);
      setIsQuotationLocked(false);
      setQuotationMeta(null);
      return [];
    }
    setLoading(true);
    try {
      const res = await fetch(
        `${BASE_URL}/PhotographyReservation/GetPackagesByReservation/${reservationId}`,
        { headers: authHeaders() }
      );
      const data = await readApiJson(res);
      const sc = data?.statusCode ?? data?.StatusCode;
      if (sc === -99 || sc === "FAILED" || (sc !== 200 && sc !== "SUCCESS" && !data?.result && !data?.Result)) {
        if (!silent) toast.error(data?.message || data?.Message || "Failed to load packages");
        return [];
      }
      const result = data?.result ?? data?.Result ?? {};
      const packages = Array.isArray(result.packages)
        ? result.packages
        : Array.isArray(result.Packages)
          ? result.Packages
          : Array.isArray(result)
            ? result
            : [];
      const normalized = packages.map(normalizePackageLine);
      setLines(normalized.length ? normalized : []);
      setQuotationMeta({
        quotationId: result.quotationId ?? result.QuotationId ?? null,
        quotationNo: result.quotationNo ?? result.QuotationNo ?? null,
        quotationStatus: result.quotationStatus ?? result.QuotationStatus ?? null,
        quotationStatusName: result.quotationStatusName ?? result.QuotationStatusName ?? null,
      });
      const lockedIds =
        result.lockedPackageIds ??
        result.LockedPackageIds ??
        normalized
          .filter((l) => isPackageConfirmationLocked(l))
          .map((l) => Number(l.packageId))
          .filter(Boolean);
      setQuotationPackageIds(Array.isArray(lockedIds) ? lockedIds.map(Number).filter(Boolean) : []);
      setIsQuotationLocked(
        (Array.isArray(lockedIds) && lockedIds.length > 0) ||
          !!(result.isQuotationLocked ?? result.IsQuotationLocked)
      );
      setTotals({
        packageTotal: Number(result.packageTotal ?? result.PackageTotal ?? 0),
        quotationNetTotal: Number(result.quotationNetTotal ?? result.QuotationNetTotal ?? 0),
        balanceDue: Number(result.balanceDue ?? result.BalanceDue ?? 0),
      });
      return normalized;
    } catch (err) {
      if (!silent) toast.error(err?.message || "Failed to load packages");
      return [];
    } finally {
      setLoading(false);
    }
  }, [reservationId, enabled]);

  useEffect(() => {
    if (autoLoad && reservationId && enabled) reload();
  }, [autoLoad, reservationId, enabled, reload]);

  const persist = useCallback(
    async (nextLines) => {
      if (!reservationId) {
        toast.error("Reservation is required to save packages");
        return false;
      }
      setSaving(true);
      try {
        // Keep delivered rows if the client payload omitted them.
        const payloadLines = [...(nextLines || [])];
        const payloadIds = new Set(
          payloadLines.map((l) => Number(l.packageId)).filter(Boolean)
        );
        (lines || []).forEach((l) => {
          const id = Number(l.packageId);
          if (!id || payloadIds.has(id) || !l.isDelivered) return;
          payloadLines.push(l);
          payloadIds.add(id);
        });

        const res = await fetch(`${BASE_URL}/PhotographyReservation/SyncReservationPackages`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            reservationId: Number(reservationId),
            packages: linesToSyncPayload(payloadLines),
          }),
        });
        const data = await readApiJson(res);
        const sc = data?.statusCode ?? data?.StatusCode;
        const failed = sc === -99 || sc === "FAILED" || sc === "Failed";
        if (failed) {
          const msg = data?.message || data?.Message || "Failed to save packages";
          toast.error(msg);
          await reload({ silent: true });
          return false;
        }
        const result = data?.result ?? data?.Result ?? {};
        const packages = Array.isArray(result.packages)
          ? result.packages
          : Array.isArray(result.Packages)
            ? result.Packages
            : null;
        if (packages) {
          // Keep in-progress draft rows (not yet confirmed with Add).
          const drafts = (nextLines || []).filter((l) => l.isDraft);
          const normalized = packages.map(normalizePackageLine);
          setLines([...normalized, ...drafts.map((d) => ({ ...d }))]);
          const lockedIds =
            result.lockedPackageIds ??
            result.LockedPackageIds ??
            normalized
              .filter((l) => isPackageConfirmationLocked(l))
              .map((l) => Number(l.packageId))
              .filter(Boolean);
          setQuotationPackageIds(Array.isArray(lockedIds) ? lockedIds.map(Number).filter(Boolean) : []);
          setIsQuotationLocked(
            (Array.isArray(lockedIds) && lockedIds.length > 0) ||
              !!(result.isQuotationLocked ?? result.IsQuotationLocked)
          );
          setQuotationMeta({
            quotationId: result.quotationId ?? result.QuotationId ?? null,
            quotationNo: result.quotationNo ?? result.QuotationNo ?? null,
            quotationStatus: result.quotationStatus ?? result.QuotationStatus ?? null,
            quotationStatusName: result.quotationStatusName ?? result.QuotationStatusName ?? null,
          });
          setTotals({
            packageTotal: Number(result.packageTotal ?? result.PackageTotal ?? 0),
            quotationNetTotal: Number(result.quotationNetTotal ?? result.QuotationNetTotal ?? 0),
            balanceDue: Number(result.balanceDue ?? result.BalanceDue ?? 0),
          });
        } else {
          setLines(nextLines);
        }
        onChangedRef.current?.({ reservationId, lines: packages || nextLines });
        return true;
      } catch (err) {
        toast.error(err?.message || "Failed to save packages");
        await reload({ silent: true });
        return false;
      } finally {
        setSaving(false);
      }
    },
    [reservationId, reload, lines]
  );

  const addLine = useCallback(() => {
    // New package form opens at the top of the list.
    setLines((prev) => {
      if (prev.some((l) => l.isDraft)) return prev;
      return [emptyPackageLine(), ...prev];
    });
  }, []);

  const requestRemoveLine = useCallback(
    (idx) => {
      const line = lines[idx];
      if (isPackageConfirmationLocked(line)) {
        const key = String(line?.confirmationStatusName || "").toLowerCase();
        if (line?.isDelivered) {
          toast.error(
            `Cannot remove "${line.packageName || "this package"}" because its deliverable is already marked delivered.`
          );
        } else if (key.includes("reject")) {
          toast.error(
            "This package is rejected. The payment handler must delete it from the quotation before it can be removed here."
          );
        } else {
          toast.error(
            "This package is confirmed. It can only be removed by the payment handler from the quotation."
          );
        }
        return;
      }
      setRemoveIndex(idx);
    },
    [lines]
  );

  const markDelivered = useCallback(
    async (packageId, isDelivered = true) => {
      if (!reservationId || !packageId) return false;
      try {
        const res = await fetch(`${BASE_URL}/PhotographyReservation/MarkReservationPackageDelivered`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            reservationId: Number(reservationId),
            packageId: Number(packageId),
            isDelivered: !!isDelivered,
          }),
        });
        const data = await readApiJson(res);
        const sc = data?.statusCode ?? data?.StatusCode;
        if (sc === -99 || sc === "FAILED") {
          toast.error(data?.message || data?.Message || "Failed to update delivery");
          return false;
        }
        await reload();
        onChangedRef.current?.({ reservationId });
        return true;
      } catch (err) {
        toast.error(err?.message || "Failed to update delivery");
        return false;
      }
    },
    [reservationId, reload]
  );

  const cancelRemove = useCallback(() => setRemoveIndex(null), []);

  const confirmRemove = useCallback(async () => {
    if (removeIndex == null) return false;
    const idx = removeIndex;
    setRemoveIndex(null);
    const next = lines.filter((_, i) => i !== idx);
    setLines(next);
    if (!reservationId) return true;
    return persist(next);
  }, [removeIndex, lines, reservationId, persist]);

  const updateLinesAndPersist = useCallback(
    async (updater) => {
      let next;
      setLines((prev) => {
        next = typeof updater === "function" ? updater(prev) : updater;
        return next;
      });
      if (!reservationId) return true;
      return persist(typeof updater === "function" ? next : updater);
    },
    [reservationId, persist]
  );

  const applyCatalogHydration = useCallback((catalogPackages) => {
    setLines((prev) => hydrateCategoryIds(prev, catalogPackages));
  }, []);

  const removeConfirmMessage =
    quotationMeta?.quotationId && !isQuotationLocked
      ? "This package will also be removed from the linked quotation. Continue?"
      : "Remove this package from the reservation?";

  return {
    lines,
    setLines,
    loading,
    saving,
    isQuotationLocked,
    quotationMeta,
    quotationPackageIds,
    reload,
    persist,
    addLine,
    requestRemoveLine,
    cancelRemove,
    confirmRemove,
    removeIndex,
    removeConfirmMessage,
    updateLinesAndPersist,
    applyCatalogHydration,
    emptyPackageLine,
    markDelivered,
    totals,
  };
}
