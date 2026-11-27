import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import { toast } from "react-toastify";
import { formatCurrency } from "@/components/utils/formatHelper";
import {
  emptyPackageLine,
  hydrateCategoryIds,
  isPackageConfirmationLocked,
  packageConfirmationKey,
} from "@/utils/photography/reservationPackageUtils";

/**
 * Shared Packages editor (Category / Package / Variant / Price / Qty / Total).
 * Used by reservation detail and quotation create/edit.
 */
export default function ReservationPackagesEditor({
  lines,
  setLines,
  catalogPackages = [],
  categories = [],
  disabled = false,
  locked = false,
  title = "Packages",
  showHeader = true,
  onAdd,
  onRequestRemove,
  removeIndex = null,
  removeConfirmMessage = "Remove this package?",
  onConfirmRemove,
  onCancelRemove,
  onPackageSelected,
  persistOnChange = false,
  onPersist,
  showDeliveryControls = false,
  onMarkDelivered,
  /** Force stacked cards (use in narrow side panels). */
  compact = false,
  /** PackageIds already on a locked quotation — those rows stay non-removable. */
  lockedPackageIds = [],
  /**
   * Reservation flow: Add Package opens a draft form; user fills details then clicks Add to save.
   */
  confirmToAdd = false,
  /** Payment handler: confirm/reject individual packages (one quotation card, mixed statuses OK). */
  canConfirmPackage = false,
  canRejectPackage = false,
  onConfirmPackage,
  onRejectPackage,
  /** Line indexes with invalid unit price (qty > 0 but price is 0/empty). */
  invalidPriceIndexes = [],
  onPriceValidityChange,
}) {
  const [expandedLines, setExpandedLines] = useState({});
  // Quotation lock must NOT hide Add Package — users can still add more reservation packages.
  const readOnly = disabled;
  const lockedIdSet = useMemo(
    () => new Set((lockedPackageIds || []).map(Number).filter(Boolean)),
    [lockedPackageIds]
  );
  const isRowMembershipLocked = (line) => {
    if (isPackageConfirmationLocked(line)) return true;
    const id = Number(line?.packageId);
    return !!(locked && id && lockedIdSet.has(id));
  };
  const WIDE = "700px";
  const shouldAutoPersist = persistOnChange && !confirmToAdd;

  // Re-hydrate whenever lines or catalog change (catalog often loads before packages).
  const linePkgKey = lines.map((l) => `${l.packageId || ""}:${l.categoryId || ""}`).join("|");
  useEffect(() => {
    if (!catalogPackages?.length) return;
    setLines((prev) => hydrateCategoryIds(prev, catalogPackages));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogPackages, linePkgKey]);

  const categoryOptions = useMemo(() => {
    const normalize = (c) => ({
      id: Number(c.id ?? c.Id),
      name: c.name || c.Name || `Category ${c.id ?? c.Id}`,
    });
    if (categories.length > 0) {
      return categories.map(normalize).filter((c) => c.id > 0);
    }
    const map = new Map();
    catalogPackages.forEach((p) => {
      const id = p.categoryId ?? p.CategoryId;
      if (!id || map.has(Number(id))) return;
      map.set(Number(id), {
        id: Number(id),
        name: p.categoryName || p.CategoryName || `Category ${id}`,
      });
    });
    // Also include category from loaded lines when catalog is incomplete.
    lines.forEach((l) => {
      const id = Number(l.categoryId);
      if (!id || map.has(id)) return;
      map.set(id, { id, name: l.categoryName || `Category ${id}` });
    });
    return Array.from(map.values());
  }, [categories, catalogPackages, lines]);

  const getPackagesForCategory = (categoryId) => {
    if (!categoryId) return [];
    return catalogPackages.filter(
      (p) => Number(p.categoryId ?? p.CategoryId) === Number(categoryId)
    );
  };

  const getPackageOptionsForLine = (line, lineIdx) => {
    const list = getPackagesForCategory(line.categoryId);
    const usedIds = new Set(
      lines
        .filter((l, i) => i !== lineIdx && !l.isDraft && Number(l.packageId) > 0)
        .map((l) => Number(l.packageId))
    );
    // Same package cannot appear twice; same category with a different package is allowed.
    const available = list.filter(
      (p) => !usedIds.has(Number(p.id)) || Number(p.id) === Number(line.packageId)
    );
    if (!line.packageId) return available;
    if (available.some((p) => Number(p.id) === Number(line.packageId))) return available;
    const selected = catalogPackages.find((p) => Number(p.id) === Number(line.packageId));
    return selected ? [selected, ...available] : available;
  };

  const commit = async (next, { persist = true } = {}) => {
    setLines(next);
    // confirmToAdd: only persist when explicitly requested for saved rows / Add click.
    if (persist && onPersist && (shouldAutoPersist || confirmToAdd)) await onPersist(next);
  };

  const handleCategoryChange = async (idx, categoryId) => {
    if (readOnly) return;
    const next = lines.map((l, i) =>
      i === idx
        ? {
            ...l,
            categoryId: categoryId ? Number(categoryId) : "",
            packageId: "",
            packageVariantId: "",
            packageName: "",
            unitPrice: 0,
            items: [],
          }
        : l
    );
    setExpandedLines((prev) => {
      const copy = { ...prev };
      delete copy[idx];
      return copy;
    });
    await commit(next, { persist: false });
  };

  const handlePackageChange = async (idx, packageId) => {
    if (readOnly) return;
    const persistSaved = !confirmToAdd || !lines[idx]?.isDraft;
    if (!packageId) {
      const next = lines.map((l, i) =>
        i === idx
          ? { ...l, packageId: "", packageVariantId: "", packageName: "", unitPrice: 0, items: [] }
          : l
      );
      await commit(next, { persist: persistSaved });
      return;
    }
    const pkg = catalogPackages.find((p) => Number(p.id) === Number(packageId));
    const packageItems =
      pkg?.items?.map((item, i) => ({
        packageItemId: item.id,
        lineText: item.lineText,
        displayOrder: item.displayOrder || i + 1,
        isIncluded: true,
      })) || [];
    const catId = pkg?.categoryId ?? pkg?.CategoryId;
    const next = lines.map((l, i) =>
      i === idx
        ? {
            ...l,
            categoryId: catId ? Number(catId) : l.categoryId,
            packageId: Number(packageId),
            packageName: pkg ? pkg.name : "",
            packageVariantId: "",
            unitPrice: pkg ? pkg.basePrice : 0,
            items: packageItems,
          }
        : l
    );
    if (packageItems.length > 0) setExpandedLines((prev) => ({ ...prev, [idx]: true }));
    await commit(next, { persist: persistSaved });
    onPackageSelected?.(idx, next[idx]);
  };

  const handleVariantChange = async (idx, variantId) => {
    if (readOnly) return;
    const next = lines.map((l, i) => {
      if (i !== idx) return l;
      const pkg = catalogPackages.find((p) => Number(p.id) === Number(l.packageId));
      const variant = pkg?.variants?.find((v) => Number(v.id) === Number(variantId));
      return {
        ...l,
        packageVariantId: variantId ? Number(variantId) : "",
        unitPrice: variant ? variant.price : pkg ? pkg.basePrice : l.unitPrice,
      };
    });
    await commit(next, { persist: !confirmToAdd || !lines[idx]?.isDraft });
  };

  const updateLineQty = async (idx, qty) => {
    if (readOnly) return;
    const next = lines.map((l, i) =>
      i === idx ? { ...l, qty: Math.max(1, Number(qty) || 1) } : l
    );
    await commit(next, { persist: !confirmToAdd || !lines[idx]?.isDraft });
  };

  const updateLinePrice = async (idx, price) => {
    if (readOnly) return;
    const parsed = price === "" || price == null ? "" : Number(price);
    if (Number(parsed) > 0) onPriceValidityChange?.(idx, true);
    const next = lines.map((l, i) =>
      i === idx ? { ...l, unitPrice: parsed === "" ? "" : parsed } : l
    );
    await commit(next, { persist: !confirmToAdd || !lines[idx]?.isDraft });
  };

  const toggleLineExpanded = (idx) =>
    setExpandedLines((prev) => ({ ...prev, [idx]: !prev[idx] }));

  const toggleItemIncluded = async (lineIdx, itemIdx) => {
    if (readOnly) return;
    const next = lines.map((l, i) =>
      i === lineIdx
        ? {
            ...l,
            items: l.items.map((item, j) =>
              j === itemIdx ? { ...item, isIncluded: !item.isIncluded } : item
            ),
          }
        : l
    );
    await commit(next, { persist: !confirmToAdd || !lines[lineIdx]?.isDraft });
  };

  const addPackageItem = async (lineIdx) => {
    if (readOnly) return;
    const newItem = {
      packageItemId: null,
      lineText: "",
      displayOrder: 999,
      isIncluded: true,
      isNew: true,
    };
    const next = lines.map((l, i) =>
      i === lineIdx ? { ...l, items: [...(l.items || []), newItem] } : l
    );
    await commit(next, { persist: !confirmToAdd || !lines[lineIdx]?.isDraft });
  };

  const updatePackageItemText = async (lineIdx, itemIdx, text) => {
    if (readOnly) return;
    const next = lines.map((l, i) =>
      i === lineIdx
        ? {
            ...l,
            items: l.items.map((item, j) =>
              j === itemIdx ? { ...item, lineText: text } : item
            ),
          }
        : l
    );
    await commit(next, { persist: !confirmToAdd || !lines[lineIdx]?.isDraft });
  };

  const removePackageItem = async (lineIdx, itemIdx) => {
    if (readOnly) return;
    const next = lines.map((l, i) =>
      i === lineIdx ? { ...l, items: l.items.filter((_, j) => j !== itemIdx) } : l
    );
    await commit(next, { persist: !confirmToAdd || !lines[lineIdx]?.isDraft });
  };

  const handleAdd = () => {
    if (readOnly) return;
    if (confirmToAdd && lines.some((l) => l.isDraft)) {
      toast.info("Finish the package form below, then click Add.");
      return;
    }
    if (onAdd) onAdd();
    else setLines((prev) => [emptyPackageLine(), ...prev]);
  };

  const isSameCategoryAndPackage = (a, b) =>
    Number(a?.categoryId) > 0 &&
    Number(b?.categoryId) > 0 &&
    Number(a?.packageId) > 0 &&
    Number(b?.packageId) > 0 &&
    Number(a.categoryId) === Number(b.categoryId) &&
    Number(a.packageId) === Number(b.packageId);

  const handleConfirmDraftAdd = async (idx) => {
    const line = lines[idx];
    if (!line?.isDraft) return;
    if (!Number(line.packageId)) {
      toast.error("Select a package before clicking Add.");
      return;
    }
    if (!line.categoryId) {
      toast.error("Select a category before clicking Add.");
      return;
    }
    // Two rows cannot share both the same category and the same package.
    const duplicate = lines.some(
      (l, i) => i !== idx && !l.isDraft && isSameCategoryAndPackage(l, line)
    );
    if (duplicate) {
      toast.error(
        "Category and package cannot both match another package. Change the category or the package."
      );
      return;
    }
    const samePackageOnly = lines.some(
      (l, i) => i !== idx && !l.isDraft && Number(l.packageId) === Number(line.packageId)
    );
    if (samePackageOnly) {
      toast.error("This package is already on the reservation.");
      return;
    }
    const next = lines.map((l, i) => (i === idx ? { ...l, isDraft: false } : l));
    setLines(next);
    if (onPersist) await onPersist(next);
  };

  const handleCancelDraft = (idx) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const renderItems = (l, idx) => (
    <Box sx={{ py: 1, px: 2, bgcolor: "action.hover" }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="subtitle2">Package Items</Typography>
        {!readOnly && (
          <Button size="small" startIcon={<AddCircleOutlineIcon />} onClick={() => addPackageItem(idx)}>
            Add Item
          </Button>
        )}
      </Box>
      {l.items?.length ? (
        <List dense disablePadding>
          {l.items.map((item, itemIdx) => (
            <ListItem
              key={itemIdx}
              dense
              sx={{
                bgcolor: "background.paper",
                mb: 0.5,
                borderRadius: 1,
                opacity: item.isIncluded ? 1 : 0.5,
              }}
              secondaryAction={
                !readOnly ? (
                  <IconButton edge="end" size="small" color="error" onClick={() => removePackageItem(idx, itemIdx)}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                ) : null
              }
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <IconButton size="small" disabled={readOnly} onClick={() => toggleItemIncluded(idx, itemIdx)}>
                  {item.isIncluded ? (
                    <CheckBoxIcon fontSize="small" color="success" />
                  ) : (
                    <CheckBoxOutlineBlankIcon fontSize="small" />
                  )}
                </IconButton>
              </ListItemIcon>
              {item.isNew && !readOnly ? (
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Enter item description"
                  value={item.lineText}
                  onChange={(e) => updatePackageItemText(idx, itemIdx, e.target.value)}
                  sx={{ mr: 1 }}
                />
              ) : (
                <ListItemText
                  primary={item.lineText}
                  sx={{ textDecoration: item.isIncluded ? "none" : "line-through", wordBreak: "break-word" }}
                />
              )}
            </ListItem>
          ))}
        </List>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
          No items in this package.
        </Typography>
      )}
    </Box>
  );

  const savedPackageNumber = (idx) =>
    lines.slice(0, idx + 1).filter((x) => !x.isDraft).length;

  const renderCard = (l, idx) => {
    const pkg = catalogPackages.find((p) => Number(p.id) === Number(l.packageId));
    const variants = pkg?.variants || [];
    const categoryPackages = getPackageOptionsForLine(l, idx);
    const hasItems = l.items && l.items.length > 0;
    const includedCount = hasItems ? l.items.filter((i) => i.isIncluded).length : 0;
    const isDraft = !!l.isDraft;
    const membershipLocked = !isDraft && isRowMembershipLocked(l);
    const rowLocked = readOnly || !!l.isDelivered || membershipLocked;
    return (
      <Paper
        key={idx}
        variant="outlined"
        sx={{
          p: 1.5,
          mb: 1.5,
          overflow: "hidden",
          minWidth: 0,
          borderColor: isDraft ? "primary.main" : undefined,
          bgcolor: isDraft ? "rgba(25,118,210,0.04)" : undefined,
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} mb={1}>
          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle2" color="text.secondary">
              {isDraft ? "New package" : `Package ${savedPackageNumber(idx)}`}
            </Typography>
            {isDraft && <Chip size="small" color="primary" variant="outlined" label="Fill details, then Add" />}
            {l.isDelivered && <Chip size="small" color="success" label="Delivered" />}
            {!isDraft && !l.isDelivered && packageConfirmationKey(l) === "pending" && (
              <Chip size="small" color="warning" variant="outlined" label="Pending" />
            )}
            {!isDraft && !l.isDelivered && packageConfirmationKey(l) === "confirmed" && (
              <Chip size="small" color="success" variant="outlined" label="Approved" />
            )}
            {!isDraft && packageConfirmationKey(l) === "rejected" && (
              <Chip size="small" color="error" variant="outlined" label="Rejected" />
            )}
          </Stack>
          <Stack direction="row" spacing={0.5} alignItems="center" flexShrink={0}>
            {!isDraft && packageConfirmationKey(l) === "pending" && canConfirmPackage && (
              <Button size="small" color="success" onClick={() => onConfirmPackage?.(l.packageId)}>
                Confirm
              </Button>
            )}
            {!isDraft && packageConfirmationKey(l) === "pending" && canRejectPackage && (
              <Button size="small" color="error" onClick={() => onRejectPackage?.(l.packageId)}>
                Reject
              </Button>
            )}
            {!readOnly && !l.isDelivered && !membershipLocked && !isDraft && (
              <IconButton color="error" size="small" onClick={() => onRequestRemove?.(idx)}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            )}
            {/* Rejected packages: payment handler may delete from quotation (cascades to reservation). */}
            {!readOnly && !isDraft && packageConfirmationKey(l) === "rejected" && canRejectPackage && (
              <IconButton color="error" size="small" onClick={() => onRequestRemove?.(idx)} aria-label="Delete rejected package">
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            )}
            {isDraft && !readOnly && (
              <IconButton color="error" size="small" onClick={() => handleCancelDraft(idx)} aria-label="Cancel new package">
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        </Stack>

        <Stack spacing={1.25}>
          <TextField
            select
            fullWidth
            size="small"
            label="Category"
            value={l.categoryId ? Number(l.categoryId) : ""}
            disabled={rowLocked}
            onChange={(e) => handleCategoryChange(idx, e.target.value)}
          >
            <MenuItem value="">Select category</MenuItem>
            {categoryOptions.map((c) => (
              <MenuItem key={c.id} value={c.id} sx={{ whiteSpace: "normal" }}>
                {c.name}
              </MenuItem>
            ))}
            {l.categoryId &&
              !categoryOptions.some((c) => Number(c.id) === Number(l.categoryId)) && (
                <MenuItem value={Number(l.categoryId)}>
                  {l.categoryName || `Category ${l.categoryId}`}
                </MenuItem>
              )}
          </TextField>
          <TextField
            select
            fullWidth
            size="small"
            label="Package"
            value={l.packageId || ""}
            disabled={rowLocked || !l.categoryId}
            onChange={(e) => handlePackageChange(idx, e.target.value)}
          >
            <MenuItem value="">{l.categoryId ? "Select package" : "Select category first"}</MenuItem>
            {categoryPackages.map((p) => (
              <MenuItem key={p.id} value={p.id} sx={{ whiteSpace: "normal" }}>
                {p.name}
              </MenuItem>
            ))}
          </TextField>
          {variants.length > 0 && (
            <TextField
              select
              fullWidth
              size="small"
              label="Variant"
              value={l.packageVariantId || ""}
              disabled={rowLocked}
              onChange={(e) => handleVariantChange(idx, e.target.value)}
            >
              <MenuItem value="">Base</MenuItem>
              {variants.map((v) => (
                <MenuItem key={v.id} value={v.id}>
                  {v.variantName}
                </MenuItem>
              ))}
            </TextField>
          )}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr 1fr", sm: "1fr 1fr auto" },
              gap: 1,
              alignItems: "end",
            }}
          >
            <TextField
              size="small"
              label="Unit Price"
              fullWidth
              value={l.unitPrice}
              disabled={rowLocked}
              error={invalidPriceIndexes.includes(idx)}
              title={
                invalidPriceIndexes.includes(idx) ? "Price required (cannot be 0)" : undefined
              }
              onChange={(e) => updateLinePrice(idx, e.target.value)}
            />
            <TextField
              type="number"
              size="small"
              label="Qty"
              fullWidth
              value={l.qty}
              disabled={rowLocked}
              onChange={(e) => updateLineQty(idx, e.target.value)}
              inputProps={{ min: 1 }}
            />
            <Typography
              variant="body2"
              fontWeight={600}
              sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, py: 1, whiteSpace: "nowrap" }}
            >
              Total: {formatCurrency((Number(l.unitPrice) || 0) * (Number(l.qty) || 0))}
            </Typography>
          </Box>

          {confirmToAdd && isDraft && !readOnly && (
            <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ pt: 0.5 }}>
              <Button size="small" onClick={() => handleCancelDraft(idx)}>
                Cancel
              </Button>
              <Button size="small" variant="contained" onClick={() => handleConfirmDraftAdd(idx)}>
                Add
              </Button>
            </Stack>
          )}
        </Stack>

        {hasItems && !isDraft && (
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mt: 1.25, cursor: "pointer" }}
            onClick={() => toggleLineExpanded(idx)}
          >
            <Chip
              size="small"
              label={`${includedCount}/${l.items.length} items`}
              color={includedCount === l.items.length ? "success" : "warning"}
              variant="outlined"
            />
            <IconButton size="small">
              {expandedLines[idx] ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            </IconButton>
          </Box>
        )}
        <Collapse in={!!expandedLines[idx]}>{renderItems(l, idx)}</Collapse>
      </Paper>
    );
  };

  const cardsSx = compact
    ? { display: "block", mt: 1 }
    : {
        display: "block",
        mt: 1,
        [`@container pkg-editor (min-width: ${WIDE})`]: { display: "none" },
      };

  const tableSx = compact
    ? { display: "none" }
    : {
        display: "none",
        mt: 1,
        overflowX: "auto",
        [`@container pkg-editor (min-width: ${WIDE})`]: { display: "block" },
      };

  return (
    <Box
      sx={{
        containerType: "inline-size",
        containerName: "pkg-editor",
        width: "100%",
        minWidth: 0,
        overflow: "hidden",
      }}
    >
      {showHeader && (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          mb={1}
        >
          <Typography variant="h6">{title}</Typography>
          {!readOnly && (
            <Button size="small" startIcon={<AddCircleOutlineIcon />} onClick={handleAdd} sx={{ alignSelf: { xs: "flex-end", sm: "auto" } }}>
              Add Package
            </Button>
          )}
        </Stack>
      )}

      {lines.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          No packages added
        </Typography>
      ) : (
        <>
          <Box sx={cardsSx}>{lines.map((l, idx) => renderCard(l, idx))}</Box>

          <Box sx={tableSx}>
            <Table size="small" sx={{ tableLayout: "fixed", width: "100%", minWidth: 780 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: "15%" }}>Category</TableCell>
                  <TableCell sx={{ width: "20%" }}>Package</TableCell>
                  <TableCell sx={{ width: "12%" }}>Variant</TableCell>
                  <TableCell sx={{ width: "14%" }}>Unit Price</TableCell>
                  <TableCell sx={{ width: "8%" }}>Qty</TableCell>
                  <TableCell sx={{ width: "15%" }} align="right">
                    Total
                  </TableCell>
                  <TableCell sx={{ width: "16%" }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {lines.map((l, idx) => {
                  const pkg = catalogPackages.find((p) => Number(p.id) === Number(l.packageId));
                  const variants = pkg?.variants || [];
                  const categoryPackages = getPackageOptionsForLine(l, idx);
                  const hasItems = l.items && l.items.length > 0;
                  const includedCount = hasItems ? l.items.filter((i) => i.isIncluded).length : 0;
                  const membershipLocked = isRowMembershipLocked(l);
                  const rowLocked = readOnly || !!l.isDelivered || membershipLocked;
                  return (
                    <React.Fragment key={idx}>
                      <TableRow>
                        <TableCell sx={{ overflow: "hidden", verticalAlign: "middle", py: 1 }}>
                          <TextField
                            select
                            fullWidth
                            size="small"
                            value={l.categoryId ? Number(l.categoryId) : ""}
                            disabled={rowLocked}
                            onChange={(e) => handleCategoryChange(idx, e.target.value)}
                            sx={{
                              minWidth: 0,
                              "& .MuiOutlinedInput-root": { height: 40 },
                              "& .MuiSelect-select": {
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                py: "8.5px",
                              },
                            }}
                          >
                            <MenuItem value="">Select</MenuItem>
                            {categoryOptions.map((c) => (
                              <MenuItem key={c.id} value={c.id}>
                                {c.name}
                              </MenuItem>
                            ))}
                            {l.categoryId &&
                              !categoryOptions.some((c) => Number(c.id) === Number(l.categoryId)) && (
                                <MenuItem value={Number(l.categoryId)}>
                                  {l.categoryName || `Category ${l.categoryId}`}
                                </MenuItem>
                              )}
                          </TextField>
                        </TableCell>
                        <TableCell sx={{ overflow: "hidden", verticalAlign: "middle", py: 1 }}>
                          <Box display="flex" alignItems="center" gap={0.5} minWidth={0}>
                            <TextField
                              select
                              fullWidth
                              size="small"
                              value={l.packageId || ""}
                              disabled={rowLocked || !l.categoryId}
                              onChange={(e) => handlePackageChange(idx, e.target.value)}
                              sx={{
                                minWidth: 0,
                                "& .MuiOutlinedInput-root": { height: 40 },
                                "& .MuiSelect-select": {
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  py: "8.5px",
                                },
                              }}
                            >
                              <MenuItem value="">{l.categoryId ? "Select" : "Select category first"}</MenuItem>
                              {categoryPackages.map((p) => (
                                <MenuItem key={p.id} value={p.id}>
                                  {p.name}
                                </MenuItem>
                              ))}
                            </TextField>
                            {l.packageId && (
                              <IconButton
                                size="small"
                                onClick={() => toggleLineExpanded(idx)}
                                title={
                                  hasItems
                                    ? `${includedCount}/${l.items.length} items`
                                    : "Package items"
                                }
                                sx={{
                                  flexShrink: 0,
                                  width: 32,
                                  height: 32,
                                  border: "1px solid",
                                  borderColor: "divider",
                                  borderRadius: 1,
                                  position: "relative",
                                }}
                              >
                                {expandedLines[idx] ? (
                                  <ExpandLessIcon fontSize="small" />
                                ) : (
                                  <ExpandMoreIcon fontSize="small" />
                                )}
                                {hasItems && (
                                  <Box
                                    component="span"
                                    sx={{
                                      position: "absolute",
                                      top: -6,
                                      right: -6,
                                      minWidth: 16,
                                      height: 16,
                                      px: 0.35,
                                      borderRadius: 8,
                                      bgcolor:
                                        includedCount === l.items.length ? "#10B981" : "#F59E0B",
                                      color: "#fff",
                                      fontSize: 9,
                                      fontWeight: 700,
                                      lineHeight: "16px",
                                      textAlign: "center",
                                    }}
                                  >
                                    {includedCount}/{l.items.length}
                                  </Box>
                                )}
                              </IconButton>
                            )}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ overflow: "hidden", verticalAlign: "middle", py: 1 }}>
                          {variants.length > 0 ? (
                            <TextField
                              select
                              fullWidth
                              size="small"
                              value={l.packageVariantId || ""}
                              disabled={rowLocked}
                              onChange={(e) => handleVariantChange(idx, e.target.value)}
                              sx={{
                                minWidth: 0,
                                "& .MuiOutlinedInput-root": { height: 40 },
                                "& .MuiSelect-select": {
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  py: "8.5px",
                                },
                              }}
                            >
                              <MenuItem value="">Base</MenuItem>
                              {variants.map((v) => (
                                <MenuItem key={v.id} value={v.id}>
                                  {v.variantName}
                                </MenuItem>
                              ))}
                            </TextField>
                          ) : (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ lineHeight: "40px", px: 0.5 }}
                            >
                              -
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ verticalAlign: "middle", py: 1 }}>
                          <TextField
                            size="small"
                            fullWidth
                            value={l.unitPrice}
                            disabled={rowLocked}
                            error={invalidPriceIndexes.includes(idx)}
                            title={
                              invalidPriceIndexes.includes(idx)
                                ? "Price required (cannot be 0)"
                                : undefined
                            }
                            onChange={(e) => updateLinePrice(idx, e.target.value)}
                            inputProps={{ style: { textAlign: "right" } }}
                            sx={{
                              "& .MuiOutlinedInput-root": { height: 40 },
                              "& .MuiOutlinedInput-input": { px: 1 },
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ verticalAlign: "middle", py: 1 }}>
                          <TextField
                            type="number"
                            size="small"
                            fullWidth
                            value={l.qty}
                            disabled={rowLocked}
                            onChange={(e) => updateLineQty(idx, e.target.value)}
                            inputProps={{ min: 1, style: { textAlign: "center" } }}
                            sx={{
                              "& .MuiOutlinedInput-root": { height: 40 },
                              "& .MuiOutlinedInput-input": { px: 0.5 },
                            }}
                          />
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            verticalAlign: "middle",
                            py: 1,
                            pr: 1.5,
                            fontWeight: 600,
                          }}
                        >
                          {formatCurrency((Number(l.unitPrice) || 0) * (Number(l.qty) || 0))}
                        </TableCell>
                        <TableCell
                          sx={{
                            verticalAlign: "middle",
                            whiteSpace: "nowrap",
                            py: 1,
                            overflow: "hidden",
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={0.75}
                            alignItems="center"
                            justifyContent="flex-end"
                            sx={{ minWidth: 0 }}
                          >
                            {l.isDelivered && (
                              <Chip size="small" color="success" label="Delivered" sx={{ maxWidth: 88 }} />
                            )}
                            {!l.isDelivered && packageConfirmationKey(l) === "pending" && (
                              <Chip
                                size="small"
                                color="warning"
                                variant="outlined"
                                label="Pending"
                                sx={{ maxWidth: 80 }}
                              />
                            )}
                            {!l.isDelivered && packageConfirmationKey(l) === "confirmed" && (
                              <Chip
                                size="small"
                                color="success"
                                variant="outlined"
                                label="Confirmed"
                                sx={{ maxWidth: 88 }}
                              />
                            )}
                            {packageConfirmationKey(l) === "rejected" && (
                              <Chip
                                size="small"
                                color="error"
                                variant="outlined"
                                label="Rejected"
                                sx={{ maxWidth: 80 }}
                              />
                            )}
                            {!readOnly && !l.isDelivered && !membershipLocked && (
                              <IconButton
                                color="error"
                                size="small"
                                onClick={() => onRequestRemove?.(idx)}
                                sx={{ flexShrink: 0 }}
                              >
                                <DeleteOutlineIcon fontSize="inherit" />
                              </IconButton>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                      {l.packageId && (
                        <TableRow>
                          <TableCell colSpan={7} sx={{ p: 0, border: expandedLines[idx] ? undefined : "none" }}>
                            <Collapse in={!!expandedLines[idx]} timeout="auto" unmountOnExit>
                              {renderItems(l, idx)}
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </>
      )}

      <Dialog open={removeIndex != null} onClose={onCancelRemove} maxWidth="xs" fullWidth>
        <DialogTitle>Remove package?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">{removeConfirmMessage}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={onCancelRemove}>Cancel</Button>
          <Button color="error" variant="contained" onClick={onConfirmRemove}>
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
