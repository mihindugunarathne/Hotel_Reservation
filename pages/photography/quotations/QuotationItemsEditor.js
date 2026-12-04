import React from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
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
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { formatCurrency } from "@/components/utils/formatHelper";

export const emptyQuotationItem = () => ({
  id: null,
  itemId: null,
  itemName: "",
  unitPrice: "",
  qty: 1,
  confirmationStatus: 1,
  confirmationStatusName: "Pending",
});

const isItemConfirmed = (row) =>
  Number(row?.confirmationStatus) === 2 ||
  String(row?.confirmationStatusName || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "")
    .includes("confirm") ||
  String(row?.confirmationStatusName || "")
    .toLowerCase()
    .includes("approv");

const itemStatusLabel = (row) => (isItemConfirmed(row) ? "Confirmed" : "Pending");

/**
 * Standalone priced items editor for photography quotations.
 */
export default function QuotationItemsEditor({
  items = [],
  setItems,
  disabled = false,
  showHeader = true,
  onAdd,
  invalidIndexes = [],
  onValidityChange,
  canConfirmItem = false,
  onConfirmItem,
}) {
  const readOnly = disabled;

  const handleAdd = () => {
    if (onAdd) onAdd();
    else setItems((prev) => [...prev, emptyQuotationItem()]);
  };

  const removeAt = (idx) => {
    const row = items[idx];
    if (isItemConfirmed(row)) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateField = (idx, key, value) => {
    if (isItemConfirmed(items[idx])) return;
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [key]: value } : row)));
    if (onValidityChange && (key === "itemName" || key === "unitPrice" || key === "qty")) {
      const next = { ...items[idx], [key]: value };
      const nameOk = String(next.itemName || "").trim().length > 0;
      const qtyOk = Number(next.qty) >= 1;
      const priceOk = Number(next.unitPrice) >= 0 && !Number.isNaN(Number(next.unitPrice));
      onValidityChange(idx, nameOk && qtyOk && priceOk);
    }
  };

  const lineTotal = (row) =>
    (Number(row.unitPrice) || 0) * Math.max(1, Number(row.qty) || 0);

  const renderStatus = (row) => {
    const confirmed = isItemConfirmed(row);
    return (
      <Chip
        size="small"
        label={itemStatusLabel(row)}
        color={confirmed ? "success" : "warning"}
        sx={{ height: 22, fontSize: 11 }}
      />
    );
  };

  const renderApprove = (row) => {
    if (!canConfirmItem || isItemConfirmed(row) || !row?.id || !onConfirmItem) return null;
    return (
      <Button
        size="small"
        variant="outlined"
        color="success"
        startIcon={<CheckCircleOutlineIcon fontSize="small" />}
        onClick={() => onConfirmItem(row.id)}
      >
        Approve
      </Button>
    );
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {showHeader && (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          mb={1}
        >
          <Typography variant="h6">Items</Typography>
          {!readOnly && (
            <Button
              size="small"
              startIcon={<AddCircleOutlineIcon />}
              onClick={handleAdd}
              sx={{ alignSelf: { xs: "flex-end", sm: "auto" } }}
            >
              Add Items
            </Button>
          )}
        </Stack>
      )}

      {items.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          No items added
        </Typography>
      ) : (
        <>
          <Box sx={{ display: { xs: "block", md: "none" }, mt: 1 }}>
            {items.map((row, idx) => {
              const locked = readOnly || isItemConfirmed(row);
              return (
                <Paper key={row.id || idx} variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="subtitle2" color="text.secondary">
                        Item {idx + 1}
                      </Typography>
                      {renderStatus(row)}
                    </Stack>
                    {!locked && (
                      <IconButton color="error" size="small" onClick={() => removeAt(idx)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Item"
                    value={row.itemName}
                    disabled={locked}
                    error={invalidIndexes.includes(idx) && !String(row.itemName || "").trim()}
                    onChange={(e) => updateField(idx, "itemName", e.target.value)}
                    sx={{ mb: 1 }}
                  />
                  <Stack direction="row" spacing={1}>
                    <TextField
                      type="number"
                      size="small"
                      label="Unit Price"
                      fullWidth
                      value={row.unitPrice}
                      disabled={locked}
                      error={invalidIndexes.includes(idx)}
                      inputProps={{ min: 0, step: "0.01" }}
                      onChange={(e) => updateField(idx, "unitPrice", e.target.value)}
                    />
                    <TextField
                      type="number"
                      size="small"
                      label="Qty"
                      fullWidth
                      value={row.qty}
                      disabled={locked}
                      inputProps={{ min: 1 }}
                      onChange={(e) =>
                        updateField(idx, "qty", Math.max(1, Number(e.target.value) || 1))
                      }
                    />
                  </Stack>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mt={1}>
                    {renderApprove(row)}
                    <Typography fontWeight={600}>{formatCurrency(lineTotal(row))}</Typography>
                  </Box>
                </Paper>
              );
            })}
          </Box>

          <Box sx={{ display: { xs: "none", md: "block" }, mt: 1, overflowX: "auto" }}>
            <Table size="small" sx={{ tableLayout: "fixed", width: "100%", minWidth: 680 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: "32%" }}>Item</TableCell>
                  <TableCell sx={{ width: "14%" }}>Unit Price</TableCell>
                  <TableCell sx={{ width: "10%" }}>Qty</TableCell>
                  <TableCell sx={{ width: "14%" }} align="right">
                    Total
                  </TableCell>
                  <TableCell sx={{ width: "14%" }}>Status</TableCell>
                  <TableCell sx={{ width: "16%" }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((row, idx) => {
                  const locked = readOnly || isItemConfirmed(row);
                  return (
                    <TableRow key={row.id || idx}>
                      <TableCell>
                        <TextField
                          fullWidth
                          size="small"
                          placeholder="Item name"
                          value={row.itemName}
                          disabled={locked}
                          error={invalidIndexes.includes(idx) && !String(row.itemName || "").trim()}
                          onChange={(e) => updateField(idx, "itemName", e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="number"
                          size="small"
                          fullWidth
                          value={row.unitPrice}
                          disabled={locked}
                          error={invalidIndexes.includes(idx)}
                          inputProps={{ min: 0, step: "0.01" }}
                          onChange={(e) => updateField(idx, "unitPrice", e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="number"
                          size="small"
                          fullWidth
                          value={row.qty}
                          disabled={locked}
                          inputProps={{ min: 1 }}
                          onChange={(e) =>
                            updateField(idx, "qty", Math.max(1, Number(e.target.value) || 1))
                          }
                        />
                      </TableCell>
                      <TableCell align="right">{formatCurrency(lineTotal(row))}</TableCell>
                      <TableCell>{renderStatus(row)}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                          {renderApprove(row)}
                          {!locked && (
                            <IconButton color="error" size="small" onClick={() => removeAt(idx)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        </>
      )}
    </Box>
  );
}
