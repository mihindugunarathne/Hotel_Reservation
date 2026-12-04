import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  InputAdornment,
  MenuItem,
  Pagination,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import { ToastContainer, toast } from "react-toastify";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import HotelOperationsPageHeader from "@/components/hotel-reservation/HotelOperationsPageHeader";
import {
  CATEGORY,
  ROOM_SERVICE_ORDER_STATUS,
  ROOM_SERVICE_ORDER_STATUS_LABEL,
} from "@/utils/hotel-reservation/constants";
import { apiOk, money } from "@/utils/hotel-reservation/api";
import {
  POS_BLUE,
  POS_INK,
  POS_MUTED,
  posOutlinedButtonSx,
  posPanelSx,
  posPrimaryButtonSx,
  posSearchFieldSx,
  posTableCardSx,
} from "@/utils/hotel-reservation/posTheme";
import BASE_URL from "Base/api";

function formatDt(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

function orderStatusChipSx(status) {
  switch (Number(status)) {
    case ROOM_SERVICE_ORDER_STATUS.Received:
      return { bgcolor: "#DBEAFE", color: "#1D4ED8" };
    case ROOM_SERVICE_ORDER_STATUS.Preparing:
      return { bgcolor: "#FEF3C7", color: "#B45309" };
    case ROOM_SERVICE_ORDER_STATUS.OutForDelivery:
      return { bgcolor: "#E0E7FF", color: "#4338CA" };
    case ROOM_SERVICE_ORDER_STATUS.Delivered:
      return { bgcolor: "#DCFCE7", color: "#15803D" };
    case ROOM_SERVICE_ORDER_STATUS.Rejected:
      return { bgcolor: "#FEE2E2", color: "#B91C1C" };
    case ROOM_SERVICE_ORDER_STATUS.Cancelled:
      return { bgcolor: "#F1F5F9", color: POS_MUTED };
    default:
      return { bgcolor: "#F1F5F9", color: POS_MUTED };
  }
}

export default function HotelReservationRoomServiceOrdersPage() {
  const router = useRouter();
  const { navigate, update } = IsPermissionEnabled(CATEGORY.roomServiceOrder);
  const [properties, setProperties] = useState([]);
  const [propertyFilter, setPropertyFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [reverseReason, setReverseReason] = useState("");
  const [acting, setActing] = useState(false);

  const {
    data: list,
    totalCount,
    page,
    pageSize,
    search,
    setSearch,
    setPage,
    setExtraQuery,
    fetchData: fetchList,
    loading,
  } = usePaginatedFetch(
    "HotelReservationRoomServiceOrder/GetOrdersPaged",
    "",
    20,
    false,
    false
  );

  useEffect(() => {
    if (!navigate) return;
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/HotelReservationProperty/GetActiveProperties`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((p) => setProperties(p.result || p.Result || []));
  }, [navigate]);

  useEffect(() => {
    const extra = {
      ...(propertyFilter ? { propertyId: propertyFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    };
    setExtraQuery(extra);
    fetchList(1, search, pageSize, false, "", extra);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyFilter, statusFilter]);

  const refresh = useCallback(() => {
    const extra = {
      ...(propertyFilter ? { propertyId: propertyFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    };
    fetchList(page, search, pageSize, false, "", extra);
  }, [fetchList, page, search, pageSize, propertyFilter, statusFilter]);

  const hdr = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
  });

  const openDetail = async (id) => {
    const res = await fetch(`${BASE_URL}/HotelReservationRoomServiceOrder/GetOrderDetail?orderId=${id}`, {
      headers: hdr(),
    });
    const json = await res.json();
    if (!apiOk(json)) {
      toast.error(json?.message || "Could not load order");
      return;
    }
    setDetail(json.result || json.Result);
    setRejectReason("");
    setDetailOpen(true);
  };

  useEffect(() => {
    const id = router.query?.orderId;
    if (!navigate || !id) return;
    const n = Number(id);
    if (Number.isFinite(n) && n > 0) openDetail(n);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, router.query?.orderId]);

  const statusAction = async (action, reason) => {
    if (!detail) return;
    setActing(true);
    try {
      const res = await fetch(`${BASE_URL}/HotelReservationRoomServiceOrder/UpdateOrderStatus`, {
        method: "POST",
        headers: hdr(),
        body: JSON.stringify({ orderId: detail.id ?? detail.Id, action, reason: reason || null }),
      });
      const json = await res.json();
      if (!apiOk(json)) {
        toast.error(json?.message || "Update failed");
        return;
      }
      toast.success("Order updated");
      setDetail(json.result || json.Result);
      refresh();
    } finally {
      setActing(false);
    }
  };

  const billingAction = async (endpoint, body) => {
    if (!detail) return;
    setActing(true);
    try {
      const res = await fetch(`${BASE_URL}/HotelReservationRoomServiceOrder/${endpoint}`, {
        method: "POST",
        headers: hdr(),
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!apiOk(json)) {
        toast.error(json?.message || "Action failed");
        return;
      }
      toast.success("Billing updated");
      setDetail(json.result || json.Result);
      setReverseReason("");
      refresh();
    } finally {
      setActing(false);
    }
  };

  if (!navigate) return <AccessDenied />;

  const pageCount = Math.max(1, Math.ceil((totalCount || 0) / pageSize));
  const st = detail?.status ?? detail?.Status;

  const filterSelectSx = {
    minWidth: { xs: "100%", sm: 180 },
    flex: { md: "0 1 180px" },
    "& .MuiOutlinedInput-root": { borderRadius: 2.5, minHeight: 48, bgcolor: "#fff", fontWeight: 600 },
  };

  return (
    <>
      <ToastContainer />
      <HotelOperationsPageHeader
        title="Room service orders"
        subtitle="Kitchen queue and billing"
        actions={
          <Button startIcon={<RefreshIcon />} onClick={refresh} variant="outlined" sx={posOutlinedButtonSx}>
            Refresh
          </Button>
        }
      />

      <Stack spacing={2}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} flexWrap="wrap" useFlexGap>
          <TextField
            fullWidth
            placeholder="Search reference, guest, room…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              const extra = {
                ...(propertyFilter ? { propertyId: propertyFilter } : {}),
                ...(statusFilter ? { status: statusFilter } : {}),
              };
              fetchList(1, e.target.value, pageSize, false, "", extra);
              setPage(1);
            }}
            sx={{ ...posSearchFieldSx, flex: { md: "1 1 280px" } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: POS_MUTED, fontSize: 22 }} />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={filterSelectSx}>
            <InputLabel>Property</InputLabel>
            <Select value={propertyFilter} label="Property" onChange={(e) => setPropertyFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={filterSelectSx}>
            <InputLabel>Status</InputLabel>
            <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {Object.entries(ROOM_SERVICE_ORDER_STATUS_LABEL).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Box sx={posTableCardSx}>
          <TableContainer>
            <Table size="medium">
              <TableHead>
                <TableRow>
                  <TableCell>Reference</TableCell>
                  <TableCell>Property</TableCell>
                  <TableCell>Room</TableCell>
                  <TableCell>Guest</TableCell>
                  <TableCell>Placed</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right" sx={{ minWidth: 88 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Stack direction="row" justifyContent="center" py={4}>
                        <CircularProgress size={32} sx={{ color: POS_BLUE }} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : !list?.length ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Typography sx={{ color: POS_MUTED, fontWeight: 600, py: 3, textAlign: "center" }}>
                        No orders
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((row) => {
                    const status = row.status ?? row.Status;
                    const id = row.id ?? row.Id;
                    const chip = orderStatusChipSx(status);
                    return (
                      <TableRow
                        key={id}
                        hover
                        sx={{ cursor: "pointer", "&:hover": { bgcolor: "#F8FAFC" } }}
                        onClick={() => openDetail(id)}
                      >
                        <TableCell sx={{ fontWeight: 800, color: POS_INK }}>
                          {row.publicReference ?? row.PublicReference}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{row.propertyName ?? row.PropertyName}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{row.roomNumber ?? row.RoomNumber}</TableCell>
                        <TableCell>{row.guestName ?? row.GuestName}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{formatDt(row.placedOnUtc ?? row.PlacedOnUtc)}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={row.statusLabel ?? row.StatusLabel ?? ROOM_SERVICE_ORDER_STATUS_LABEL[status]}
                            sx={{ fontWeight: 800, borderRadius: 1.5, ...chip }}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {row.currencyCode ?? row.CurrencyCode} {money(row.subTotal ?? row.SubTotal)}
                        </TableCell>
                        <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => openDetail(id)}
                            sx={{ ...posOutlinedButtonSx, minHeight: 36, px: 1.5, fontSize: 13 }}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {totalCount > pageSize ? (
          <Pagination
            sx={{
              display: "flex",
              justifyContent: "center",
              "& .MuiPaginationItem-root.Mui-selected": { bgcolor: POS_BLUE, color: "#fff" },
            }}
            count={pageCount}
            page={page}
            onChange={(_, p) => {
              setPage(p);
              const extra = {
                ...(propertyFilter ? { propertyId: propertyFilter } : {}),
                ...(statusFilter ? { status: statusFilter } : {}),
              };
              fetchList(p, search, pageSize, false, "", extra);
            }}
          />
        ) : null}
      </Stack>

      <Dialog
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, border: "1px solid #E6EBF2" } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: POS_INK }}>
          {detail?.publicReference ?? detail?.PublicReference ?? "Order"}
        </DialogTitle>
        <DialogContent dividers sx={{ borderColor: "#E2E8F0" }}>
          {detail ? (
            <>
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                {detail.propertyName ?? detail.PropertyName} · Room {detail.roomNumber ?? detail.RoomNumber} ·{" "}
                {detail.guestName ?? detail.GuestName}
              </Typography>
              <Typography variant="body2" sx={{ color: POS_MUTED, fontWeight: 600, mb: 1.5 }}>
                Placed {formatDt(detail.placedOnUtc ?? detail.PlacedOnUtc)}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                <Chip
                  size="small"
                  label={detail.statusLabel ?? detail.StatusLabel}
                  sx={{ fontWeight: 800, borderRadius: 1.5, ...orderStatusChipSx(st) }}
                />
                {detail.billingStatusLabel ?? detail.BillingStatusLabel ? (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={detail.billingStatusLabel ?? detail.BillingStatusLabel}
                    sx={{ fontWeight: 700, borderRadius: 1.5, borderColor: "#E2E8F0" }}
                  />
                ) : null}
              </Stack>
              {detail.preparationNotes ?? detail.PreparationNotes ? (
                <AlertNote text={`Guest note: ${detail.preparationNotes ?? detail.PreparationNotes}`} />
              ) : null}
              <Box sx={{ ...posPanelSx, overflow: "hidden", mt: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800, color: POS_MUTED, fontSize: 11, textTransform: "uppercase" }}>
                        Item
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: POS_MUTED, fontSize: 11, textTransform: "uppercase" }}>
                        Qty
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: POS_MUTED, fontSize: 11, textTransform: "uppercase" }}>
                        Price
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: POS_MUTED, fontSize: 11, textTransform: "uppercase" }}>
                        Total
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(detail.lines ?? detail.Lines ?? []).map((l) => (
                      <TableRow key={`${l.menuItemId}-${l.name}`}>
                        <TableCell sx={{ fontWeight: 600 }}>{l.name ?? l.Name}</TableCell>
                        <TableCell align="right">{l.quantity ?? l.Quantity}</TableCell>
                        <TableCell align="right">{money(l.unitPrice ?? l.UnitPrice)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{money(l.lineTotal ?? l.LineTotal)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
              <Typography variant="body1" fontWeight={800} align="right" sx={{ mt: 2, color: POS_INK }}>
                Total: {detail.currencyCode ?? detail.CurrencyCode} {money(detail.subTotal ?? detail.SubTotal)}
              </Typography>
              {st === ROOM_SERVICE_ORDER_STATUS.Received && update ? (
                <TextField
                  fullWidth
                  size="small"
                  label="Rejection reason (required to reject)"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  sx={{ mt: 2, ...posSearchFieldSx }}
                />
              ) : null}
              {update && (detail.canReverseBilling ?? detail.CanReverseBilling) ? (
                <TextField
                  fullWidth
                  size="small"
                  label="Reversal reason (required)"
                  value={reverseReason}
                  onChange={(e) => setReverseReason(e.target.value)}
                  sx={{ mt: 2, ...posSearchFieldSx }}
                />
              ) : null}
            </>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 2.5, pb: 2, gap: 1, flexWrap: "wrap" }}>
          <Button onClick={() => setDetailOpen(false)} sx={posOutlinedButtonSx}>
            Close
          </Button>
          {update && detail ? (
            <>
              {st === ROOM_SERVICE_ORDER_STATUS.Received ? (
                <>
                  <Button color="error" disabled={acting} onClick={() => statusAction(4, rejectReason)} sx={posOutlinedButtonSx}>
                    Reject
                  </Button>
                  <Button variant="contained" disabled={acting} onClick={() => statusAction(1)} sx={posPrimaryButtonSx}>
                    Start preparing
                  </Button>
                </>
              ) : null}
              {st === ROOM_SERVICE_ORDER_STATUS.Preparing ? (
                <Button variant="contained" disabled={acting} onClick={() => statusAction(2)} sx={posPrimaryButtonSx}>
                  Out for delivery
                </Button>
              ) : null}
              {st === ROOM_SERVICE_ORDER_STATUS.OutForDelivery ? (
                <Button variant="contained" disabled={acting} onClick={() => statusAction(3)} sx={posPrimaryButtonSx}>
                  Delivered
                </Button>
              ) : null}
              {(detail.canPostLegacyBilling ?? detail.CanPostLegacyBilling) ? (
                <Button
                  disabled={acting}
                  onClick={() =>
                    billingAction("PostLegacyBilling", {
                      orderId: detail.id ?? detail.Id,
                      reason: null,
                    })
                  }
                  sx={posOutlinedButtonSx}
                >
                  Post to room bill
                </Button>
              ) : null}
              {(detail.canMarkLegacyUnbilled ?? detail.CanMarkLegacyUnbilled) ? (
                <Button
                  disabled={acting}
                  onClick={() =>
                    billingAction("MarkLegacyUnbilled", {
                      orderId: detail.id ?? detail.Id,
                      reason: null,
                    })
                  }
                  sx={posOutlinedButtonSx}
                >
                  Mark legacy unbilled
                </Button>
              ) : null}
              {(detail.canReverseBilling ?? detail.CanReverseBilling) ? (
                <Button
                  color="error"
                  disabled={acting || !reverseReason.trim()}
                  onClick={() =>
                    billingAction("ReverseOrderBilling", {
                      orderId: detail.id ?? detail.Id,
                      reason: reverseReason.trim(),
                    })
                  }
                  sx={posOutlinedButtonSx}
                >
                  Reverse billing
                </Button>
              ) : null}
            </>
          ) : null}
        </DialogActions>
      </Dialog>
    </>
  );
}

function AlertNote({ text }) {
  return (
  <Box sx={{ ...posPanelSx, p: 1.25, bgcolor: "#FFFBEB", borderColor: "#FDE68A" }}>
    <Typography variant="body2" sx={{ fontWeight: 600, color: "#92400E" }}>
      {text}
    </Typography>
  </Box>
  );
}