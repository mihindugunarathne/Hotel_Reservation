import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import styles from "@/styles/PageTitle.module.css";
import Link from "next/link";
import Grid from "@mui/material/Grid";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Paper,
  Select,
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
import { ToastContainer, toast } from "react-toastify";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import usePaginatedFetch from "@/components/hooks/usePaginatedFetch";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import {
  CATEGORY,
  ROOM_SERVICE_ORDER_STATUS,
  ROOM_SERVICE_ORDER_STATUS_COLOR,
  ROOM_SERVICE_ORDER_STATUS_LABEL,
} from "@/utils/hotel-reservation/constants";
import { apiOk, money } from "@/utils/hotel-reservation/api";
import BASE_URL from "Base/api";

function formatDt(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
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
    setPageSize,
    setExtraQuery,
    fetchData: fetchList,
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

  return (
    <>
      <ToastContainer />
      <div className={styles.pageTitle}>
        <h1>Room service orders</h1>
        <ul>
          <li><Link href="/hotel-reservation/dashboard/">Hotel Reservation</Link></li>
          <li>Room service orders</li>
        </ul>
      </div>
      <Grid container spacing={1} sx={{ mb: 2 }}>
        <Grid item xs={12} md={4}>
          <Search className="search-form">
            <StyledInputBase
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
            />
          </Search>
        </Grid>
        <Grid item xs={6} md={3}>
          <FormControl fullWidth size="small">
            <InputLabel>Property</InputLabel>
            <Select value={propertyFilter} label="Property" onChange={(e) => setPropertyFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {properties.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={6} md={3}>
          <FormControl fullWidth size="small">
            <InputLabel>Status</InputLabel>
            <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {Object.entries(ROOM_SERVICE_ORDER_STATUS_LABEL).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={2} display="flex" justifyContent={{ xs: "flex-start", md: "flex-end" }}>
          <Button startIcon={<RefreshIcon />} onClick={refresh}>Refresh</Button>
        </Grid>
      </Grid>

      <TableContainer component={Paper}>
        <Table className="dark-table" size="small">
          <TableHead>
            <TableRow>
              <TableCell>Reference</TableCell>
              <TableCell>Property</TableCell>
              <TableCell>Room</TableCell>
              <TableCell>Guest</TableCell>
              <TableCell>Placed</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {!list?.length ? (
              <TableRow>
                <TableCell colSpan={8}><Typography color="text.secondary">No orders</Typography></TableCell>
              </TableRow>
            ) : (
              list.map((row) => {
                const status = row.status ?? row.Status;
                return (
                  <TableRow key={row.id ?? row.Id} hover sx={{ cursor: "pointer" }} onClick={() => openDetail(row.id ?? row.Id)}>
                    <TableCell>{row.publicReference ?? row.PublicReference}</TableCell>
                    <TableCell>{row.propertyName ?? row.PropertyName}</TableCell>
                    <TableCell>{row.roomNumber ?? row.RoomNumber}</TableCell>
                    <TableCell>{row.guestName ?? row.GuestName}</TableCell>
                    <TableCell>{formatDt(row.placedOnUtc ?? row.PlacedOnUtc)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={row.statusLabel ?? row.StatusLabel ?? ROOM_SERVICE_ORDER_STATUS_LABEL[status]}
                        color={ROOM_SERVICE_ORDER_STATUS_COLOR[status] || "default"}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {row.currencyCode ?? row.CurrencyCode} {money(row.subTotal ?? row.SubTotal)}
                    </TableCell>
                    <TableCell><Button size="small">View</Button></TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {totalCount > pageSize ? (
        <Pagination
          sx={{ mt: 2, display: "flex", justifyContent: "center" }}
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

      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{detail?.publicReference ?? detail?.PublicReference ?? "Order"}</DialogTitle>
        <DialogContent dividers>
          {detail ? (
            <>
              <Typography variant="body2" gutterBottom>
                {detail.propertyName ?? detail.PropertyName} · Room {detail.roomNumber ?? detail.RoomNumber} · {detail.guestName ?? detail.GuestName}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Placed {formatDt(detail.placedOnUtc ?? detail.PlacedOnUtc)}
              </Typography>
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 1 }}>
                <Chip
                  size="small"
                  label={detail.statusLabel ?? detail.StatusLabel}
                  color={ROOM_SERVICE_ORDER_STATUS_COLOR[st] || "default"}
                />
                {detail.billingStatusLabel ?? detail.BillingStatusLabel ? (
                  <Chip size="small" variant="outlined" label={detail.billingStatusLabel ?? detail.BillingStatusLabel} />
                ) : null}
              </Box>
              {detail.preparationNotes ?? detail.PreparationNotes ? (
                <AlertNote text={`Guest note: ${detail.preparationNotes ?? detail.PreparationNotes}`} />
              ) : null}
              <Table size="small" sx={{ mt: 1 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Item</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell align="right">Price</TableCell>
                    <TableCell align="right">Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(detail.lines ?? detail.Lines ?? []).map((l) => (
                    <TableRow key={`${l.menuItemId}-${l.name}`}>
                      <TableCell>{l.name ?? l.Name}</TableCell>
                      <TableCell align="right">{l.quantity ?? l.Quantity}</TableCell>
                      <TableCell align="right">{money(l.unitPrice ?? l.UnitPrice)}</TableCell>
                      <TableCell align="right">{money(l.lineTotal ?? l.LineTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Typography variant="body1" fontWeight={700} align="right" sx={{ mt: 1 }}>
                Total: {detail.currencyCode ?? detail.CurrencyCode} {money(detail.subTotal ?? detail.SubTotal)}
              </Typography>
              {st === ROOM_SERVICE_ORDER_STATUS.Received && update ? (
                <Box sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Rejection reason (required to reject)"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                </Box>
              ) : null}
              {update && (detail.canReverseBilling ?? detail.CanReverseBilling) ? (
                <Box sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Reversal reason (required)"
                    value={reverseReason}
                    onChange={(e) => setReverseReason(e.target.value)}
                  />
                </Box>
              ) : null}
            </>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailOpen(false)}>Close</Button>
          {update && detail ? (
            <>
              {st === ROOM_SERVICE_ORDER_STATUS.Received ? (
                <>
                  <Button color="error" disabled={acting} onClick={() => statusAction(4, rejectReason)}>Reject</Button>
                  <Button variant="contained" disabled={acting} onClick={() => statusAction(1)}>Start preparing</Button>
                </>
              ) : null}
              {st === ROOM_SERVICE_ORDER_STATUS.Preparing ? (
                <Button variant="contained" disabled={acting} onClick={() => statusAction(2)}>Out for delivery</Button>
              ) : null}
              {st === ROOM_SERVICE_ORDER_STATUS.OutForDelivery ? (
                <Button variant="contained" disabled={acting} onClick={() => statusAction(3)}>Delivered</Button>
              ) : null}
              {(detail.canPostLegacyBilling ?? detail.CanPostLegacyBilling) ? (
                <Button
                  disabled={acting}
                  onClick={() => billingAction("PostLegacyBilling", {
                    orderId: detail.id ?? detail.Id,
                    reason: null,
                  })}
                >
                  Post to room bill
                </Button>
              ) : null}
              {(detail.canMarkLegacyUnbilled ?? detail.CanMarkLegacyUnbilled) ? (
                <Button
                  disabled={acting}
                  onClick={() => billingAction("MarkLegacyUnbilled", {
                    orderId: detail.id ?? detail.Id,
                    reason: null,
                  })}
                >
                  Mark legacy unbilled
                </Button>
              ) : null}
              {(detail.canReverseBilling ?? detail.CanReverseBilling) ? (
                <Button
                  color="error"
                  disabled={acting || !reverseReason.trim()}
                  onClick={() => billingAction("ReverseOrderBilling", {
                    orderId: detail.id ?? detail.Id,
                    reason: reverseReason.trim(),
                  })}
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
    <Typography variant="body2" sx={{ mt: 1, p: 1, bgcolor: "action.hover", borderRadius: 1 }}>
      {text}
    </Typography>
  );
}