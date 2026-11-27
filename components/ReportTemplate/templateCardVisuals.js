import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import AssignmentReturnOutlinedIcon from "@mui/icons-material/AssignmentReturnOutlined";
import MoveToInboxOutlinedIcon from "@mui/icons-material/MoveToInboxOutlined";
import OutboxOutlinedIcon from "@mui/icons-material/OutboxOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import NoteAltOutlinedIcon from "@mui/icons-material/NoteAltOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import UndoOutlinedIcon from "@mui/icons-material/UndoOutlined";
import PointOfSaleOutlinedIcon from "@mui/icons-material/PointOfSaleOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";
import PendingActionsOutlinedIcon from "@mui/icons-material/PendingActionsOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import HandymanOutlinedIcon from "@mui/icons-material/HandymanOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import ReceiptOutlinedIcon from "@mui/icons-material/ReceiptOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import ViewListOutlinedIcon from "@mui/icons-material/ViewListOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import ShowChartOutlinedIcon from "@mui/icons-material/ShowChartOutlined";
import DonutSmallOutlinedIcon from "@mui/icons-material/DonutSmallOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import PeopleOutlinedIcon from "@mui/icons-material/PeopleOutlined";

/** Soft ERP accent colors for card banners (hex). */
const C = {
  blue: "#2563eb",
  indigo: "#4f46e5",
  teal: "#0d9488",
  cyan: "#0891b2",
  green: "#16a34a",
  lime: "#65a30d",
  amber: "#d97706",
  orange: "#ea580c",
  rose: "#e11d48",
  pink: "#db2777",
  slate: "#475569",
  violet: "#7c3aed",
  sky: "#0284c7",
  emerald: "#059669",
  red: "#dc2626",
};

const BY_KEY = {
  GRN: { Icon: MoveToInboxOutlinedIcon, color: C.teal },
  PO: { Icon: ShoppingCartOutlinedIcon, color: C.blue },
  GRNRETURN: { Icon: AssignmentReturnOutlinedIcon, color: C.orange },
  SHIPMENT: { Icon: LocalShippingOutlinedIcon, color: C.indigo },
  STOCKDISPATCH: { Icon: OutboxOutlinedIcon, color: C.cyan },
  STOCKADJUSTMENT: { Icon: TuneOutlinedIcon, color: C.amber },
  STOCKDETAILS: { Icon: ListAltOutlinedIcon, color: C.slate },
  STOCKDETAILSITEM: { Icon: CategoryOutlinedIcon, color: C.sky },
  INVOICE: { Icon: ReceiptLongOutlinedIcon, color: C.blue },
  SALESORDER: { Icon: RequestQuoteOutlinedIcon, color: C.indigo },
  SALESQUOTATION: { Icon: DescriptionOutlinedIcon, color: C.violet },
  DAILYDEPOSIT: { Icon: AccountBalanceWalletOutlinedIcon, color: C.emerald },
  CREDITNOTE: { Icon: NoteAltOutlinedIcon, color: C.rose },
  RECEIPT: { Icon: PaymentsOutlinedIcon, color: C.green },
  SHIFT: { Icon: AccessTimeOutlinedIcon, color: C.amber },
  SHIPMENTINVOICE: { Icon: LocalShippingOutlinedIcon, color: C.pink },
  DAYEND: { Icon: EventAvailableOutlinedIcon, color: C.slate },
  SALESRETURN: { Icon: UndoOutlinedIcon, color: C.orange },
  POSDAYEND: { Icon: PointOfSaleOutlinedIcon, color: C.violet },
  CASHINOUT: { Icon: SwapHorizOutlinedIcon, color: C.teal },
  DAILYOUTSTANDING: { Icon: PendingActionsOutlinedIcon, color: C.red },
  SERVICEJOBCARD: { Icon: BuildOutlinedIcon, color: C.indigo },
  SERVICEREPAIRESTIMATE: { Icon: HandymanOutlinedIcon, color: C.amber },
  SERVICEINTAKERECEIPT: { Icon: FactCheckOutlinedIcon, color: C.teal },
  SERVICEWORKAUTH: { Icon: VerifiedOutlinedIcon, color: C.green },
  SERVICEINVOICE: { Icon: ReceiptOutlinedIcon, color: C.blue },
  SERVICEPURCHASEINVOICE: { Icon: ShoppingBagOutlinedIcon, color: C.cyan },
  STOCKBALANCESTATEMENT: { Icon: AssessmentOutlinedIcon, color: C.blue },
  STOCKBALANCESTATEMENTSIMPLE: { Icon: TableChartOutlinedIcon, color: C.sky },
  STOCKBALANCESTATEMENTDETAIL: { Icon: ViewListOutlinedIcon, color: C.indigo },
  STOCKMOVEMENTREPORT: { Icon: TrendingUpOutlinedIcon, color: C.teal },
  STOCKMOVEMENTREPORTSIMPLE: { Icon: ShowChartOutlinedIcon, color: C.cyan },
  PONOTESSUMMARY: { Icon: ShoppingCartOutlinedIcon, color: C.violet },
  GRNNOTESSUMMARY: { Icon: MoveToInboxOutlinedIcon, color: C.emerald },
  GRNNOTESSUMMARYSIMPLE: { Icon: Inventory2OutlinedIcon, color: C.green },
  SHIPMENTSUMMARY: { Icon: LocalShippingOutlinedIcon, color: C.orange },
  SALESSUMMARY: { Icon: PointOfSaleOutlinedIcon, color: C.blue },
  SALESPERSONWISESALESSUMMARY: { Icon: PeopleOutlinedIcon, color: C.indigo },
  CUSTOMERPAYMENTSUMMARY: { Icon: PaymentsOutlinedIcon, color: C.emerald },
  OUTSTANDINGREPORT: { Icon: PendingActionsOutlinedIcon, color: C.rose },
  SHIFTSUMMARY: { Icon: AccessTimeOutlinedIcon, color: C.amber },
  BANKHISTORY: { Icon: AccountBalanceOutlinedIcon, color: C.slate },
  CASHBOOKSUMMARY: { Icon: AccountBalanceWalletOutlinedIcon, color: C.teal },
  CASHFLOWSUMMARY: { Icon: SwapHorizOutlinedIcon, color: C.cyan },
  PROFITABILITYREPORT: { Icon: DonutSmallOutlinedIcon, color: C.violet },
  COMPANYWISEPROFIT: { Icon: BusinessOutlinedIcon, color: C.pink },
};

const FALLBACK = { Icon: DescriptionOutlinedIcon, color: C.blue };

/**
 * Returns a distinct icon + accent color for a template card.
 */
export function getTemplateCardVisual(template) {
  const reportKey = String(template?.reportKey || "").trim().toUpperCase();
  if (reportKey && BY_KEY[reportKey]) return BY_KEY[reportKey];

  const hay = `${template?.key || ""} ${template?.title || ""}`.toLowerCase();
  if (hay.includes("grn") || hay.includes("goods received")) return BY_KEY.GRN;
  if (hay.includes("purchase") || hay.includes("po ")) return BY_KEY.PO;
  if (hay.includes("shipment") || hay.includes("ship")) return BY_KEY.SHIPMENT;
  if (hay.includes("invoice")) return BY_KEY.INVOICE;
  if (hay.includes("stock")) return { Icon: Inventory2OutlinedIcon, color: C.teal };
  if (hay.includes("cash") || hay.includes("bank")) {
    return { Icon: AccountBalanceOutlinedIcon, color: C.slate };
  }
  if (hay.includes("service")) return BY_KEY.SERVICEJOBCARD;
  return FALLBACK;
}
