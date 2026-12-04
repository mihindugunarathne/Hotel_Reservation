/** Shared POS / front-desk visual tokens (align with new booking touch UI). */
export const POS_BLUE = "#2563EB";
export const POS_INK = "#0F172A";
export const POS_MUTED = "#64748B";
export const POS_BG = "#F3F6FB";

export const posPanelSx = {
  bgcolor: "#fff",
  border: "1px solid #E6EBF2",
  borderRadius: 3,
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
};

export const posPrimaryButtonSx = {
  minHeight: 48,
  px: 2.5,
  borderRadius: 2.5,
  fontWeight: 800,
  textTransform: "none",
  bgcolor: POS_BLUE,
  color: "#fff",
  boxShadow: "none",
  "&:hover": { bgcolor: "#1D4ED8", boxShadow: "none" },
};

/** Page-header add actions (Add booking / room / guest). */
export const posHeaderAddButtonSx = {
  ...posPrimaryButtonSx,
  whiteSpace: "nowrap",
};

export const posOutlinedButtonSx = {
  minHeight: 48,
  px: 2.5,
  borderRadius: 2.5,
  fontWeight: 800,
  textTransform: "none",
  bgcolor: "#fff",
  color: POS_INK,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: "#CBD5E1",
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
  "&:hover": {
    bgcolor: "#F8FAFC",
    borderColor: "#94A3B8",
    borderWidth: 1,
  },
};

export const posSearchFieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 2.5,
    bgcolor: "#fff",
    fontWeight: 600,
    minHeight: 48,
  },
};

export const posModalPaperSx = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { lg: 520, xs: "92vw" },
  maxWidth: 520,
  bgcolor: "#fff",
  borderRadius: 3,
  border: "1px solid #E6EBF2",
  boxShadow: "0 24px 48px rgba(15,23,42,0.12)",
  p: { xs: 2, sm: 2.5 },
  maxHeight: "90vh",
  overflow: "auto",
  outline: "none",
};

export const posTableCardSx = {
  ...posPanelSx,
  overflow: "hidden",
  "& .MuiTableHead-root .MuiTableCell-root": {
    bgcolor: "#F8FAFC",
    color: POS_MUTED,
    fontWeight: 800,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    borderBottom: "1px solid #E2E8F0",
    py: 1.25,
  },
  "& .MuiTableBody-root .MuiTableCell-root": {
    borderBottom: "1px solid #F1F5F9",
    color: POS_INK,
    fontSize: 14,
    py: 1.35,
  },
  "& .MuiTableRow-root:last-child .MuiTableCell-root": {
    borderBottom: 0,
  },
};