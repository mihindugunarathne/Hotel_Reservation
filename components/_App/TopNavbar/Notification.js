import * as React from "react";
import styles from "@/components/_App/TopNavbar/Notification.module.css";
import {
  IconButton,
  Button,
  Typography,
  Tooltip,
  Menu,
  Link,
  Badge,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
} from "@mui/material";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import CloseIcon from "@mui/icons-material/Close";
import BASE_URL from "Base/api";
import { useState } from "react";
import { formatDateWithTime } from "@/components/utils/formatHelper";
import NotificationDialog from "./NotificationDialog";
import { useEffect } from "react";
import { useRouter } from "next/router";

const SHOW_TODAY_NOTIFICATIONS_KEY = "showTodayNotifications";

const isUnread = (note) => note && !note.isRead;

const NOTIFICATION_ROUTES = {
  1: "/reservation/payment-history/",
  2: "/reservation/approval/",
  3: "/reservation/approval/",
  4: "/reservation/reservations/",
  5: "/reservation/reservations/",
  6: "/reservation/reservations/",
  7: "/reservation/charge-sheet-approval/",
  8: "/reservation/charge-sheet-approval/",
  9: "/reservation/charge-sheet-approval/",
  10: "/reservation/payment-history/",
  11: "/reservation/payment-history/",
  12: "/reservation/reservations/",
  13: "/reservation/reservations/",
  14: "/sales/credit-note/",
  15: "/inventory/stock-details/",
  16: "/finance/cheque-payments/",
  100: "/hr/leave-management/",
  101: "/hr/leave-management/",
  102: "/hr/leave-management/",
  103: "/hr/leave-management/",
  104: "/hr/expense-management/",
  105: "/hr/expense-management/",
  106: "/hr/expense-management/",
  107: "/hr/payroll/",
  108: "/hr/salary-manager/",
  109: "/hr/shifts-attendance/",
  110: "/hr/shifts-attendance/",
  111: "/hr/performance-management/",
  112: "/hr/performance-management/",
  113: "/hr/onboarding/",
  114: "/hr/onboarding/",
  115: "/hr/employee-lifecycle/",
  116: "/hr/employee-lifecycle/",
  117: "/hr/recruitment/",
  118: "/hr/recruitment/",
  119: "/hr/recruitment/",
  120: "/hr/recruitment/",
  121: "/hr/employee-lifecycle/",
  122: "/hr/employee-lifecycle/",
  123: "/sales/sales-return/",
  124: "/inquiry/inquries/",
  125: "/assets/maintenance/",
};

const getNotificationPath = (note) => {
  const type = Number(note?.notificationType ?? note?.NotificationType);
  return NOTIFICATION_ROUTES[type] || null;
};

let loginReminderChecksPromise = null;

const runLoginReminderChecks = (token) => {
  if (typeof window === "undefined" || !token) return Promise.resolve();

  const userId = localStorage.getItem("userid") || localStorage.getItem("userId") || "unknown";
  const roleId = localStorage.getItem("role") || "unknown";
  const sessionKey = `reminderCheckRun:${userId}:${roleId}`;
  if (sessionStorage.getItem(sessionKey)) return Promise.resolve();
  if (loginReminderChecksPromise) return loginReminderChecksPromise;

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  loginReminderChecksPromise = Promise.all([
    fetch(`${BASE_URL}/Notification/CheckStockExpiryNotifications`, { method: "POST", headers }),
    fetch(`${BASE_URL}/Notification/CheckChequeExpiryNotifications`, { method: "POST", headers }),
  ])
    .catch((error) => {
      console.error("Error running reminder checks:", error);
    })
    .finally(() => {
      sessionStorage.setItem(sessionKey, "true");
      loginReminderChecksPromise = null;
    });

  return loginReminderChecksPromise;
};

const Notification = () => {
  const router = useRouter();
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [view, setView] = useState(false);
  const [count, setCount] = useState(null);
  const [newNote, setNewNote] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [todayPopupOpen, setTodayPopupOpen] = useState(false);
  const [todayPopupNotes, setTodayPopupNotes] = useState([]);
  const open = Boolean(anchorEl);
  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
    // Run cheque and stock expiry checks when opening the panel so notifications are created for current data (by ChequeDate/login date)
    const token = localStorage.getItem("token");
    if (token) {
      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };
      Promise.all([
        fetch(`${BASE_URL}/Notification/CheckStockExpiryNotifications`, { method: "POST", headers }),
        fetch(`${BASE_URL}/Notification/CheckChequeExpiryNotifications`, { method: "POST", headers }),
      ])
        .then(() => fetchNotifications())
        .catch(() => fetchNotifications());
    } else {
      fetchNotifications();
    }
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  const fetchUnreadNotifications = async () => {
    try {
      const response = await fetch(`${BASE_URL}/Notification/IsUnreadNotificationAvailable`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        console.error("Failed to fetch unread notifications. Status:", response.status);
        throw new Error("Failed to fetch unread notifications");
      }

      const data = await response.json();
      setNewNote(data.result.isUnreadAvailable);
      setCount(data.result.count);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
    }
  };


  const fetchNotifications = async () => {
    try {
      const response = await fetch(`${BASE_URL}/Notification/GetAllNewNotification`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        console.error("Failed to fetch notifications. Status:", response.status);
        throw new Error("Failed to fetch notifications");
      }

      const data = await response.json();
      const list = data.result || [];
      setNotifications(list);
      return list;
    } catch (error) {
      console.error("Error fetching notifications:", error);
      setNotifications([]);
      return [];
    }
  };

  const openTodayUnreadPopup = (list) => {
    const unread = (list || []).filter(isUnread);
    if (unread.length === 0) return;
    setTodayPopupNotes(unread);
    setTodayPopupOpen(true);
  };

  const handleCloseTodayPopup = () => {
    setTodayPopupOpen(false);
  };

  const markNotificationRead = async (note) => {
    const response = await fetch(`${BASE_URL}/Notification/ReadNotification?id=${note.id}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to mark notification as read");
    }

    setTodayPopupNotes((prev) => prev.filter((item) => item.id !== note.id));
    setNotifications((prev) =>
      prev.map((item) => (item.id === note.id ? { ...item, isRead: true } : item))
    );
    fetchUnreadNotifications();
  };

  const handleTodayNoteClick = async (note) => {
    setTodayPopupOpen(false);
    try {
      await markNotificationRead(note);
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
    router.push(getNotificationPath(note) || "/notification/");
  };

  const handleViewNote = async (note) => {
    const path = getNotificationPath(note);
    if (path) {
      setAnchorEl(null);
      try {
        await markNotificationRead(note);
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
      router.push(path);
      return;
    }

    setSelectedNote(note);
    setView(true);

    try {
      await markNotificationRead(note);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  }

  const handleMarkAsRead = async () => {
    try {
      const response = await fetch(`${BASE_URL}/Notification/MarkAsReadNotifications`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch usere");
      }
      fetchUnreadNotifications();
      return true;
    } catch (error) {
      console.error("Error fetching users:", error);
      return false;
    }
  }

  const handleMarkAllFromPopup = async () => {
    const ok = await handleMarkAsRead();
    if (!ok) return;
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setTodayPopupNotes([]);
    setTodayPopupOpen(false);
  };

  const handleMarkOneFromPopup = async (note, event) => {
    event.stopPropagation();
    try {
      const response = await fetch(`${BASE_URL}/Notification/ReadNotification?id=${note.id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to mark notification as read");
      }

      setTodayPopupNotes((prev) => prev.filter((item) => item.id !== note.id));
      setNotifications((prev) =>
        prev.map((item) => (item.id === note.id ? { ...item, isRead: true } : item))
      );
      fetchUnreadNotifications();
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  useEffect(() => {
    if (!todayPopupOpen || todayPopupNotes.length > 0) return;
    setTodayPopupOpen(false);
  }, [todayPopupOpen, todayPopupNotes]);

  // On mount (e.g. after login), load notifications and run stock expiry check once per session.
  // Keep the login flag until the fetch finishes. React Strict Mode runs this effect twice
  // in development, and removing the flag on the first run cancels the popup.
  useEffect(() => {
    let cancelled = false;
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

    const loadAfterReminderChecks = async () => {
      if (!token || cancelled) return;

      await runLoginReminderChecks(token);
      if (cancelled) return;

      const list = await fetchNotifications();
      await fetchUnreadNotifications();
      if (cancelled) return;
      if (sessionStorage.getItem(SHOW_TODAY_NOTIFICATIONS_KEY) !== "true") return;

      sessionStorage.removeItem(SHOW_TODAY_NOTIFICATIONS_KEY);
      openTodayUnreadPopup(list);
    };

    if (token) {
      fetchUnreadNotifications();
      fetchNotifications();
      loadAfterReminderChecks();
    }

    const interval = setInterval(() => {
      if (localStorage.getItem("token")) fetchUnreadNotifications();
    }, 60000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <>
      <Tooltip title="Notification">
        <IconButton
          onClick={handleClick}
          size="small"
          sx={{
            backgroundColor: '#f5f5f5',
            width: '40px',
            height: '40px',
            p: 0
          }}
          aria-controls={open ? "account-menu" : undefined}
          aria-haspopup="true"
          aria-expanded={open ? "true" : undefined}
          className="ml-2 for-dark-notification"
        >
          {newNote ? (
            <Badge color="error" size="small" badgeContent={count}>
              <NotificationsActiveIcon color="action" />
            </Badge>
          ) : (
            <NotificationsActiveIcon color="action" />
          )}
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        id="account-menu"
        open={open}
        onClose={handleClose}
        onClick={handleClose}
        PaperProps={{
          elevation: 0,
          sx: {
            padding: "5px 20px 5px",
            borderRadius: "10px",
            boxShadow: "0px 10px 35px rgba(50, 110, 189, 0.2)",
            overflow: "visible",
            filter: "drop-shadow(0px 2px 8px rgba(0,0,0,0.32))",
            mt: 1.5,
            "& .MuiAvatar-root": {
              width: 32,
              height: 32,
              ml: -0.5,
              mr: 1,
            },
            "&:before": {
              content: '""',
              display: "block",
              position: "absolute",
              top: 0,
              right: 14,
              width: 10,
              height: 10,
              bgcolor: "background.paper",
              transform: "translateY(-50%) rotate(45deg)",
              zIndex: 0,
            },
          },
        }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        <div className={styles.header}>
          <Typography variant="h4">Notifications</Typography>
          <Button variant="text" onClick={() => handleMarkAsRead()}>Mark all as Read</Button>
        </div>
        <div className={styles.notification} style={{maxHeight: '50vh',overflowY: 'scroll'}}>
          {notifications.length === 0 ? <div className={styles.notificationList}>
            <Typography
              variant="h5"
              sx={{
                fontSize: "14px",
                color: "#260944",
                fontWeight: "500",
                mb: 1,
              }}
            >
              No Notifications
            </Typography>
          </div> : (notifications.map((note, index) => (
            <div key={index} className={styles.notificationList} onClick={() => handleViewNote(note)}>
              <Typography
                variant="h5"
                sx={{
                  fontSize: "15px",
                  color: "#260944",
                  fontWeight: note.isRead ? "400" : "800",
                  mb: 1,
                }}
              >
                {note.title}
              </Typography>
              <div className={styles.notificationListContent}>
                <img src="/images/comments.png" alt="PDF Icon" width={27} />
                <Typography
                  variant="h6"
                  className="ml-1"
                  sx={{
                    fontSize: "14px",
                    color: "#5B5B98",
                    fontWeight: note.isRead ? "400" : "800",
                    overflow: "hidden",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    textOverflow: "ellipsis",
                  }}
                >
                  {note.description}
                </Typography>

              </div>
              <Typography sx={{ fontSize: "12px", color: "#A9A9C8", mt: 1 }}>
                {formatDateWithTime(note.createdOn)}
              </Typography>
            </div>
          )))}
          <Typography component="div" textAlign="center">
            <Link
              href="/notification/"
              underline="none"
              sx={{
                fontSize: "13px",
                color: "#757FEF",
                fontWeight: "500",
                mt: "10px",
                display: "inline-block",
              }}
            >
              View All{" "}
              <span className={styles.rightArrow}>
                <i className="ri-arrow-right-s-line"></i>
              </span>
            </Link>
          </Typography>
        </div>
      </Menu>

      <Dialog
        open={todayPopupOpen}
        onClose={handleCloseTodayPopup}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: "16px",
            overflow: "hidden",
          },
        }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", pr: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "12px",
                bgcolor: "#EEF3FF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <NotificationsActiveIcon sx={{ color: "#177FCB" }} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: "18px", fontWeight: 700, color: "#260944", lineHeight: 1.2 }}>
                Unread Notifications
              </Typography>
              <Typography sx={{ fontSize: "13px", color: "#5B5B98", mt: 0.4 }}>
                {todayPopupNotes.length} unread notification{todayPopupNotes.length === 1 ? "" : "s"}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
            <Button
              size="small"
              onClick={handleMarkAllFromPopup}
              sx={{ textTransform: "none", whiteSpace: "nowrap" }}
            >
              Mark all as read
            </Button>
            <IconButton onClick={handleCloseTodayPopup} size="small" aria-label="Close unread notifications">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, maxHeight: "60vh" }}>
          {todayPopupNotes.map((note) => (
            <Box
              key={note.id}
              onClick={() => handleTodayNoteClick(note)}
              sx={{
                px: 3,
                py: 2,
                cursor: "pointer",
                borderBottom: "1px solid #EEF0F7",
                "&:hover": { bgcolor: "#F7F9FC" },
              }}
            >
              <Typography sx={{ fontSize: "15px", fontWeight: 700, color: "#260944" }}>
                {note.title}
              </Typography>
              <Typography
                sx={{
                  fontSize: "14px",
                  color: "#5B5B98",
                  mt: 0.5,
                  whiteSpace: "pre-wrap",
                  overflow: "hidden",
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                }}
              >
                {note.description}
              </Typography>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 0.75 }}>
                <Typography sx={{ fontSize: "12px", color: "#A9A9C8" }}>
                  {formatDateWithTime(note.createdOn)}
                </Typography>
                <Button
                  size="small"
                  onClick={(event) => handleMarkOneFromPopup(note, event)}
                  sx={{ textTransform: "none" }}
                >
                  Mark as read
                </Button>
              </Box>
            </Box>
          ))}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5, justifyContent: "space-between" }}>
          <Button onClick={handleCloseTodayPopup} color="inherit">
            Close
          </Button>
          <Button
            href="/notification/"
            variant="contained"
            onClick={handleCloseTodayPopup}
          >
            View All
          </Button>
        </DialogActions>
      </Dialog>

      <NotificationDialog
        open={view}
        onClose={() => setView(false)}
        note={selectedNote}
      />
    </>
  );
};

export default Notification;
