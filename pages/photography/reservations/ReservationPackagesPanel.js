import React, { useEffect, useState } from "react";
import { Box, CircularProgress, Stack, Typography } from "@mui/material";
import BASE_URL from "Base/api";
import { formatCurrency } from "@/components/utils/formatHelper";
import useReservationPackages from "@/hooks/useReservationPackages";
import ReservationPackagesEditor from "@/pages/photography/shared/ReservationPackagesEditor";

/**
 * Editable reservation packages (SSoT).
 * Flow: Add Package → fill details → click Add to save.
 */
export default function ReservationPackagesPanel({ reservationId, onChanged, postWedding = false }) {
  const [catalogPackages, setCatalogPackages] = useState([]);
  const [categories, setCategories] = useState([]);

  const {
    lines,
    setLines,
    loading,
    saving,
    isQuotationLocked,
    quotationPackageIds,
    addLine,
    requestRemoveLine,
    cancelRemove,
    confirmRemove,
    removeIndex,
    removeConfirmMessage,
    persist,
    applyCatalogHydration,
    totals,
  } = useReservationPackages({
    reservationId,
    enabled: !!reservationId,
    onChanged,
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    const readJson = async (res) => {
      const text = await res.text();
      if (!text?.trim()) return null;
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    };
    fetch(`${BASE_URL}/PhotographyPackage/GetActivePackages`, { headers })
      .then(readJson)
      .then((data) => {
        const list = data?.result || data?.Result || [];
        setCatalogPackages(Array.isArray(list) ? list : []);
      })
      .catch(() => setCatalogPackages([]));
    fetch(`${BASE_URL}/PhotographyPackageCategory/GetActiveCategories`, { headers })
      .then(readJson)
      .then((data) => {
        const list = data?.result || data?.Result || [];
        setCategories(Array.isArray(list) ? list : []);
      })
      .catch(() => setCategories([]));
  }, []);

  // Hydrate category after both reservation packages and catalog are available.
  useEffect(() => {
    if (!catalogPackages.length || !lines.length) return;
    if (!lines.some((l) => l.packageId && !l.categoryId)) return;
    applyCatalogHydration(catalogPackages);
  }, [catalogPackages, lines, applyCatalogHydration]);

  if (!reservationId) {
    return (
      <Typography variant="body2" color="text.secondary" align="center" py={2}>
        Save the reservation first to manage packages.
      </Typography>
    );
  }

  if (loading && lines.length === 0) {
    return (
      <Box display="flex" justifyContent="center" py={3}>
        <CircularProgress size={22} />
      </Box>
    );
  }

  return (
    <Box sx={{ pt: 1, opacity: saving ? 0.7 : 1, width: "100%", minWidth: 0, overflow: "hidden" }}>
      <Stack direction="row" spacing={1.5} useFlexGap sx={{ mb: 1.5, flexWrap: "wrap" }}>
        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Package total: <strong>{formatCurrency(totals.packageTotal || 0)}</strong>
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Quote net: <strong>{formatCurrency(totals.quotationNetTotal || 0)}</strong>
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Balance due: <strong>{formatCurrency(totals.balanceDue || 0)}</strong>
        </Typography>
      </Stack>

      <ReservationPackagesEditor
        lines={lines}
        setLines={setLines}
        catalogPackages={catalogPackages}
        categories={categories}
        locked={isQuotationLocked}
        lockedPackageIds={quotationPackageIds}
        title="Packages"
        compact
        confirmToAdd
        onAdd={addLine}
        onRequestRemove={requestRemoveLine}
        removeIndex={removeIndex}
        removeConfirmMessage={removeConfirmMessage}
        onConfirmRemove={confirmRemove}
        onCancelRemove={cancelRemove}
        persistOnChange={false}
        onPersist={persist}
      />
    </Box>
  );
}
