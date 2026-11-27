import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import {
  Alert,
  Badge,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  TextField,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import BASE_URL from "Base/api";
import { apiOk, clientRef, money } from "@/utils/hotel-reservation/api";

const PUBLIC_API = `${BASE_URL}/hotel-reservation/guest-room/public`;

function cartStorageKey(locator) {
  return `hr_rs_cart_${locator}`;
}

export default function GuestRoomServicePage() {
  const router = useRouter();
  const locator = useMemo(() => {
    if (!router.isReady) return "";
    const q = router.query.locator;
    return (Array.isArray(q) ? q[0] : q) || "";
  }, [router.isReady, router.query.locator]);

  const [tab, setTab] = useState(0);
  const [ctx, setCtx] = useState(null);
  const [menu, setMenu] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [prepNotes, setPrepNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [orderDetail, setOrderDetail] = useState(null);

  useEffect(() => {
    if (!locator || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(cartStorageKey(locator));
      if (raw) setCart(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [locator]);

  useEffect(() => {
    if (!locator || typeof window === "undefined") return;
    localStorage.setItem(cartStorageKey(locator), JSON.stringify(cart));
  }, [cart, locator]);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch(`${PUBLIC_API}/session`, { credentials: "include" });
      const json = await res.json();
      if (apiOk(json)) setSession(json.result ?? json.Result);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await fetch(`${PUBLIC_API}/orders`, { credentials: "include" });
      const json = await res.json();
      if (apiOk(json)) setOrders(json.result ?? json.Result ?? []);
      else setOrders([]);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadPage = useCallback(async () => {
    if (!locator) return;
    setLoading(true);
    setError("");
    try {
      const [ctxRes, menuRes] = await Promise.all([
        fetch(`${PUBLIC_API}/r/${encodeURIComponent(locator)}/context`),
        fetch(`${PUBLIC_API}/r/${encodeURIComponent(locator)}/menu`),
      ]);
      const ctxJson = await ctxRes.json();
      const menuJson = await menuRes.json();
      if (!apiOk(ctxJson)) {
        setError(ctxJson?.message || ctxJson?.Message || "This room menu link is not valid.");
        return;
      }
      setCtx(ctxJson.result ?? ctxJson.Result);
      if (apiOk(menuJson)) setMenu(menuJson.result ?? menuJson.Result);
      else setMenu({ categories: [] });
      await loadSession();
    } catch (e) {
      console.error(e);
      setError("Could not load the menu. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [locator, loadSession]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  useEffect(() => {
    if (tab === 2 && (session?.isVerified ?? session?.IsVerified)) loadOrders();
  }, [tab, session, loadOrders]);

  const verify = async () => {
    setVerifying(true);
    setVerifyError("");
    try {
      const res = await fetch(`${PUBLIC_API}/r/${encodeURIComponent(locator)}/verify`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: code.trim() }),
      });
      const json = await res.json();
      if (!apiOk(json)) {
        setVerifyError(json?.message || json?.Message || "Verification failed");
        return;
      }
      setSession(json.result ?? json.Result);
      setCode("");
    } catch (e) {
      console.error(e);
      setVerifyError("Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  const addToCart = (item) => {
    const id = item.menuItemId ?? item.MenuItemId;
    const name = item.name ?? item.Name;
    const price = item.sellingPrice ?? item.SellingPrice;
    const available = item.isAvailable ?? item.IsAvailable;
    if (!available) return;
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.menuItemId === id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { menuItemId: id, name, unitPrice: price, quantity: 1 }];
    });
  };

  const setQty = (menuItemId, qty) => {
    setCart((prev) => {
      if (qty < 1) return prev.filter((x) => x.menuItemId !== menuItemId);
      return prev.map((x) => (x.menuItemId === menuItemId ? { ...x, quantity: qty } : x));
    });
  };

  const cartSubtotal = cart.reduce((s, x) => s + x.unitPrice * x.quantity, 0);
  const cartCount = cart.reduce((s, x) => s + x.quantity, 0);
  const isVerified = session?.isVerified ?? session?.IsVerified;
  const propertyName = ctx?.propertyName ?? ctx?.PropertyName ?? "";
  const roomNumber = ctx?.roomNumber ?? ctx?.RoomNumber ?? "";
  const currency = menu?.currencyCode ?? menu?.CurrencyCode ?? ctx?.currencyCode ?? "LKR";
  const categories = menu?.categories ?? menu?.Categories ?? [];

  const openReview = async () => {
    if (!isVerified) {
      setTab(0);
      setVerifyError("Verify your stay before placing an order.");
      return;
    }
    if (!cart.length) return;
    setReviewOpen(true);
    setQuoteError("");
    setQuote(null);
    try {
      const res = await fetch(`${PUBLIC_API}/cart/quote`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: cart.map((x) => ({ menuItemId: x.menuItemId, quantity: x.quantity })),
        }),
      });
      const json = await res.json();
      if (!apiOk(json)) {
        setQuoteError(json?.message || json?.Message || "Could not price cart");
        return;
      }
      setQuote(json.result ?? json.Result);
    } catch {
      setQuoteError("Could not price cart");
    }
  };

  const placeOrder = async () => {
    if (!quote) return;
    setPlacing(true);
    setQuoteError("");
    try {
      const res = await fetch(`${PUBLIC_API}/orders`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: clientRef(),
          priceQuoteToken: quote.priceQuoteToken ?? quote.PriceQuoteToken,
          preparationNotes: prepNotes.trim() || null,
          lines: cart.map((x) => ({ menuItemId: x.menuItemId, quantity: x.quantity })),
        }),
      });
      const json = await res.json();
      if (!apiOk(json)) {
        setQuoteError(json?.message || json?.Message || "Could not place order");
        return;
      }
      const result = json.result ?? json.Result;
      setConfirm(result);
      setCart([]);
      setReviewOpen(false);
      setPrepNotes("");
      setTab(2);
      loadOrders();
    } catch {
      setQuoteError("Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  const openOrder = async (ref) => {
    const res = await fetch(`${PUBLIC_API}/orders/${encodeURIComponent(ref)}`, { credentials: "include" });
    const json = await res.json();
    if (apiOk(json)) setOrderDetail(json.result ?? json.Result);
  };

  const cancelOrder = async (ref) => {
    const res = await fetch(`${PUBLIC_API}/orders/${encodeURIComponent(ref)}/cancel`, {
      method: "POST",
      credentials: "include",
    });
    const json = await res.json();
    if (apiOk(json)) {
      loadOrders();
      setOrderDetail(null);
    } else {
      alert(json?.message || "Cancel failed");
    }
  };

  if (!router.isReady || loading) {
    return (
      <Box minHeight="70vh" display="flex" alignItems="center" justifyContent="center">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Head>
        <title>{propertyName ? `${propertyName} — Room ${roomNumber}` : "Room service"}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      </Head>
      <Box sx={{ minHeight: "100vh", bgcolor: "#f5f6f8", pb: 10 }}>
        <Box sx={{ bgcolor: "primary.main", color: "primary.contrastText", py: 2.5, px: 2 }}>
          <Container maxWidth="sm">
            <Typography variant="overline" sx={{ opacity: 0.85 }}>Room service</Typography>
            <Typography variant="h5" fontWeight={700}>{propertyName || "Hotel"}</Typography>
            {roomNumber ? <Typography variant="body1" sx={{ mt: 0.5 }}>Room {roomNumber}</Typography> : null}
            {isVerified ? (
              <Chip icon={<CheckCircleOutlineIcon />} label="Stay verified" size="small" sx={{ mt: 1, bgcolor: "success.dark", color: "#fff" }} />
            ) : null}
          </Container>
        </Box>

        <Container maxWidth="sm" sx={{ mt: 2 }}>
          {error ? <Alert severity="error">{error}</Alert> : null}

          {tab === 0 ? (
            <>
              {!isVerified ? (
                <Card sx={{ mb: 2 }}>
                  <CardContent>
                    <Typography variant="subtitle2" fontWeight={600}>Verify your stay to order</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      You can browse and build a cart first. Enter the code from reception to place orders.
                    </Typography>
                    <TextField fullWidth size="small" label="Access code" value={code} onChange={(e) => setCode(e.target.value)} />
                    {verifyError ? <Alert severity="error" sx={{ mt: 1 }}>{verifyError}</Alert> : null}
                    <Button fullWidth variant="contained" sx={{ mt: 1.5 }} disabled={verifying || code.trim().length < 4} onClick={verify}>
                      {verifying ? "Verifying…" : "Verify stay"}
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Alert severity="success" sx={{ mb: 2 }}>
                  {session?.message ?? session?.Message ?? "Stay verified."}
                </Alert>
              )}
              {!categories.length ? (
                <Alert severity="info">No menu items are available right now.</Alert>
              ) : (
                categories.map((cat) => {
                  const name = cat.name ?? cat.Name;
                  const items = cat.items ?? cat.Items ?? [];
                  return (
                    <Box key={name} sx={{ mb: 2 }}>
                      <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>{name}</Typography>
                      {items.map((item) => {
                        const itemName = item.name ?? item.Name;
                        const price = item.sellingPrice ?? item.SellingPrice;
                        const available = item.isAvailable ?? item.IsAvailable;
                        const img = item.imageUrl ?? item.ImageUrl;
                        const desc = item.shortDescription ?? item.ShortDescription;
                        const menuItemId = item.menuItemId ?? item.MenuItemId;
                        return (
                          <Card key={menuItemId} sx={{ mb: 1.5 }}>
                            <CardContent sx={{ display: "flex", gap: 1.5 }}>
                              {img ? <Box component="img" src={img} alt="" sx={{ width: 72, height: 72, objectFit: "cover", borderRadius: 1 }} /> : null}
                              <Box flex={1}>
                                <Box display="flex" justifyContent="space-between">
                                  <Typography fontWeight={600}>{itemName}</Typography>
                                  <Typography fontWeight={600}>{currency} {money(price)}</Typography>
                                </Box>
                                {desc ? <Typography variant="body2" color="text.secondary">{desc}</Typography> : null}
                                {!available ? <Chip size="small" label="Unavailable" color="warning" sx={{ mt: 0.5 }} /> : null}
                                <Button size="small" sx={{ mt: 1 }} disabled={!available} onClick={() => addToCart(item)}>Add</Button>
                              </Box>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </Box>
                  );
                })
              )}
            </>
          ) : null}

          {tab === 1 ? (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                Orders are not charged to your room bill automatically in this release. Reception will advise on payment.
              </Alert>
              {!cart.length ? (
                <Typography color="text.secondary">Your cart is empty.</Typography>
              ) : (
                cart.map((line) => (
                  <Card key={line.menuItemId} sx={{ mb: 1 }}>
                    <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
                      <Box>
                        <Typography fontWeight={600}>{line.name}</Typography>
                        <Typography variant="body2">{currency} {money(line.unitPrice)} each</Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={0.5}>
                        <IconButton size="small" onClick={() => setQty(line.menuItemId, line.quantity - 1)}><RemoveIcon fontSize="small" /></IconButton>
                        <Typography minWidth={24} textAlign="center">{line.quantity}</Typography>
                        <IconButton size="small" onClick={() => setQty(line.menuItemId, line.quantity + 1)}><AddIcon fontSize="small" /></IconButton>
                      </Box>
                    </CardContent>
                  </Card>
                ))
              )}
              <Typography fontWeight={700} align="right" sx={{ mt: 1 }}>
                Subtotal: {currency} {money(cartSubtotal)}
              </Typography>
              <Button fullWidth variant="contained" sx={{ mt: 2 }} disabled={!cart.length} onClick={openReview}>
                Review &amp; place order
              </Button>
            </>
          ) : null}

          {tab === 2 ? (
            !isVerified ? (
              <Alert severity="warning">Verify your stay to see your orders.</Alert>
            ) : ordersLoading ? (
              <CircularProgress size={28} />
            ) : !orders.length ? (
              <Typography color="text.secondary">No orders yet.</Typography>
            ) : (
              orders.map((o) => (
                <Card key={o.publicReference ?? o.PublicReference} sx={{ mb: 1.5 }} onClick={() => openOrder(o.publicReference ?? o.PublicReference)}>
                  <CardContent>
                    <Typography fontWeight={700}>{o.publicReference ?? o.PublicReference}</Typography>
                    <Typography variant="body2">{o.statusLabel ?? o.StatusLabel}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {currency} {money(o.subTotal ?? o.SubTotal)}
                      {(o.billingStatusLabel ?? o.BillingStatusLabel)
                        ? ` · ${o.billingStatusLabel ?? o.BillingStatusLabel}` : ""}
                    </Typography>
                  </CardContent>
                </Card>
              ))
            )
          ) : null}
        </Container>

        <PaperBottomNav tab={tab} setTab={setTab} cartCount={cartCount} />
      </Box>

      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Review order</DialogTitle>
        <DialogContent dividers>
          {quoteError ? <Alert severity="error" sx={{ mb: 1 }}>{quoteError}</Alert> : null}
          {!quote ? <CircularProgress size={24} /> : (
            <>
              {(quote.lines ?? quote.Lines ?? []).map((l) => (
                <Box key={l.menuItemId} display="flex" justifyContent="space-between" sx={{ mb: 0.5 }}>
                  <Typography variant="body2">{l.name ?? l.Name} × {l.quantity ?? l.Quantity}</Typography>
                  <Typography variant="body2">{money(l.lineTotal ?? l.LineTotal)}</Typography>
                </Box>
              ))}
              <Typography fontWeight={700} align="right" sx={{ mt: 1 }}>
                Total: {quote.currencyCode ?? quote.CurrencyCode ?? currency} {money(quote.subTotal ?? quote.SubTotal)}
              </Typography>
              <Alert severity="info" sx={{ mt: 2 }}>
                {quote.billingNotice ?? quote.BillingNotice
                  ?? "When your order is delivered, the total will be added to your room bill. Pay at checkout or with reception."}
              </Alert>
              <TextField fullWidth size="small" sx={{ mt: 2 }} label="Preparation notes (optional)" multiline minRows={2} value={prepNotes} onChange={(e) => setPrepNotes(e.target.value)} />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewOpen(false)}>Back</Button>
          <Button variant="contained" disabled={!quote || placing} onClick={placeOrder}>{placing ? "Placing…" : "Place order"}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!confirm} onClose={() => setConfirm(null)}>
        <DialogTitle>Order placed</DialogTitle>
        <DialogContent>
          <Typography variant="h6" fontWeight={700}>{confirm?.publicReference ?? confirm?.PublicReference}</Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>{confirm?.message ?? confirm?.Message}</Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setConfirm(null)}>Done</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!orderDetail} onClose={() => setOrderDetail(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{orderDetail?.publicReference ?? orderDetail?.PublicReference}</DialogTitle>
        <DialogContent dividers>
          <Typography gutterBottom>{orderDetail?.statusLabel ?? orderDetail?.StatusLabel}</Typography>
          {orderDetail?.billingStatusLabel ?? orderDetail?.BillingStatusLabel ? (
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {orderDetail?.billingStatusLabel ?? orderDetail?.BillingStatusLabel}
            </Typography>
          ) : null}
          <Typography variant="body2" fontWeight={600} gutterBottom>
            Total: {orderDetail?.currencyCode ?? orderDetail?.CurrencyCode ?? currency}{" "}
            {money(orderDetail?.subTotal ?? orderDetail?.SubTotal)}
          </Typography>
          {orderDetail?.statusMessage ?? orderDetail?.StatusMessage ? (
            <Alert severity="info" sx={{ mb: 1 }}>{orderDetail?.statusMessage ?? orderDetail?.StatusMessage}</Alert>
          ) : null}
          {(orderDetail?.lines ?? orderDetail?.Lines ?? []).map((l) => (
            <Typography key={`${l.name}-${l.quantity}`} variant="body2">
              {l.name ?? l.Name} × {l.quantity ?? l.Quantity} — {money(l.lineTotal ?? l.LineTotal)}
            </Typography>
          ))}
          {orderDetail?.preparationNotes ?? orderDetail?.PreparationNotes ? (
            <Typography variant="body2" sx={{ mt: 1 }}>Note: {orderDetail?.preparationNotes ?? orderDetail?.PreparationNotes}</Typography>
          ) : null}
        </DialogContent>
        <DialogActions>
          {(orderDetail?.canGuestCancel ?? orderDetail?.CanGuestCancel) ? (
            <Button color="error" onClick={() => cancelOrder(orderDetail.publicReference ?? orderDetail.PublicReference)}>Cancel order</Button>
          ) : null}
          <Button onClick={() => setOrderDetail(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function PaperBottomNav({ tab, setTab, cartCount }) {
  return (
    <Box sx={{ position: "fixed", bottom: 0, left: 0, right: 0, borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}>
      <BottomNavigation showLabels value={tab} onChange={(_, v) => setTab(v)}>
        <BottomNavigationAction label="Menu" icon={<RestaurantMenuIcon />} />
        <BottomNavigationAction label="Cart" icon={<Badge badgeContent={cartCount} color="primary"><ShoppingCartIcon /></Badge>} />
        <BottomNavigationAction label="My orders" icon={<ReceiptLongIcon />} />
      </BottomNavigation>
    </Box>
  );
}