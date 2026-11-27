import React, { useState } from "react";
import {
  Button,
  CircularProgress,
  Grid,
  TextField,
  Typography,
} from "@mui/material";
import Box from "@mui/material/Box";
import Modal from "@mui/material/Modal";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "Base/api";
import GetReportSettingValueByName from "@/components/utils/GetReportSettingValueByName";
import SummaryReportModeButtons, {
  REPORT_MODE,
  openSummaryHtmlReport,
  summaryModalTitle,
} from "@/components/UIElements/Modal/Reports/Summery/SummaryReportModeButtons";
import { Report } from "Base/report";
import { Catelogue } from "Base/catelogue";
import ReportFilterSelect from "@/components/utils/ReportFilterSelect";
import { parseDateRangeEnabled } from "@/components/ReportTemplate/dateRangeOption";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { xs: "94vw", sm: "80vw", md: 520, lg: 600 },
  maxWidth: 720,
  maxHeight: "90vh",
  overflowY: "auto",
  bgcolor: "background.paper",
  boxShadow: 24,
  borderRadius: 2,
  p: { xs: 2, sm: 3 },
};

const ALL_LABELS = {
  supplier: "All Suppliers",
  category: "All Categories",
  subCategory: "All Sub Categories",
  product: "All Items",
};

const OVERVIEW_LAYOUTS = {
  simple: {
    title: "Stock Balance Overview Summary Report",
    templateKey: "STOCKBALANCESTATEMENTSIMPLE",
  },
  detail: {
    title: "Stock Balance Overview Detail Report",
    templateKey: "STOCKBALANCESTATEMENTDETAIL",
  },
};

const todayIso = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export default function StockBalance({ docName, reportName, layout } = {}) {
  const overview = OVERVIEW_LAYOUTS[layout] || null;
  const warehouseId = typeof window !== "undefined" ? localStorage.getItem("warehouse") : "";
  const name = typeof window !== "undefined" ? localStorage.getItem("name") : "";
  const { data: StockBalanceReport } = GetReportSettingValueByName(reportName);

  const [open, setOpen] = useState(false);
  const [reportMode, setReportMode] = useState(REPORT_MODE.DEFAULT);
  const [supplierId, setSupplierId] = useState(0);
  const [supplierName, setSupplierName] = useState(ALL_LABELS.supplier);
  const [itemId, setItemId] = useState(0);
  const [itemName, setItemName] = useState(ALL_LABELS.product);
  const [categoryId, setCategoryId] = useState(0);
  const [categoryName, setCategoryName] = useState(ALL_LABELS.category);
  const [subCategoryId, setSubCategoryId] = useState(0);
  const [subCategoryName, setSubCategoryName] = useState(ALL_LABELS.subCategory);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [asOfDate, setAsOfDate] = useState(todayIso());
  const [dateRangeEnabled, setDateRangeEnabled] = useState(false);
  const [loadingOption, setLoadingOption] = useState(false);
  const [dateError, setDateError] = useState("");

  const singleDateMode = Boolean(overview) && !dateRangeEnabled;

  const resetFilters = () => {
    setItemId(0);
    setItemName(ALL_LABELS.product);
    setSupplierId(0);
    setSupplierName(ALL_LABELS.supplier);
    setCategoryId(0);
    setCategoryName(ALL_LABELS.category);
    setSubCategoryId(0);
    setSubCategoryName(ALL_LABELS.subCategory);
    setFromDate("");
    setToDate("");
    setAsOfDate(todayIso());
    setDateError("");
  };

  const loadDateRangeOption = async () => {
    if (!overview) return;
    setLoadingOption(true);
    try {
      const response = await fetch(
        `${BASE_URL}/ReportTemplate/GetReportTemplateByKey?reportKey=${overview.templateKey}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      const data = await response.json().catch(() => null);
      setDateRangeEnabled(parseDateRangeEnabled(data?.htmlContent || ""));
    } catch {
      setDateRangeEnabled(false);
    } finally {
      setLoadingOption(false);
    }
  };

  const handleOpen = (mode) => {
    setReportMode(mode);
    setOpen(true);
    loadDateRangeOption();
  };

  const handleClose = () => {
    setOpen(false);
    resetFilters();
  };

  const buildCrystalReportUrl = () => {
    const params = new URLSearchParams({
      InitialCatalog: Catelogue,
      reportName: StockBalanceReport || "",
      supplierId: String(supplierId || 0),
      categoryId: String(categoryId || 0),
      subCategoryid: String(subCategoryId || 0),
      productId: String(itemId || 0),
      warehouseId: warehouseId || "",
      currentUser: name || "",
    });
    // Base report = live stock (no dates). Overview layouts keep as-of / range.
    if (overview) {
      if (singleDateMode) {
        params.set("asOfDate", asOfDate);
      } else {
        if (fromDate) params.set("fromDate", fromDate);
        if (toDate) params.set("toDate", toDate);
      }
    }
    return `${Report}/${docName}?${params.toString()}`;
  };

  const openHtmlStatement = () => {
    const params = new URLSearchParams({
      supplierId: String(supplierId || 0),
      categoryId: String(categoryId || 0),
      subCategoryId: String(subCategoryId || 0),
      productId: String(itemId || 0),
      supplierName: supplierName || ALL_LABELS.supplier,
      categoryName: categoryName || ALL_LABELS.category,
      subCategoryName: subCategoryName || ALL_LABELS.subCategory,
      productName: itemName || ALL_LABELS.product,
    });
    if (overview) {
      if (singleDateMode) {
        params.set("asOfDate", asOfDate);
      } else {
        if (fromDate) params.set("fromDate", fromDate);
        if (toDate) params.set("toDate", toDate);
      }
      params.set("layout", layout);
    }
    openSummaryHtmlReport("/reports/stock-balance/print", params, reportMode === REPORT_MODE.EXCEL);
  };

  const handleSubmit = () => {
    // Base Stock Balance Report is always live/current stock — no date filter.
    if (overview) {
      if (singleDateMode) {
        if (!asOfDate) {
          setDateError("Select the As At Date.");
          return;
        }
      } else if (!fromDate || !toDate) {
        setDateError("Select both From Date and To Date.");
        return;
      }
    }
    setDateError("");
    if (reportMode === REPORT_MODE.CUSTOM) {
      window.open(buildCrystalReportUrl(), "_blank");
    } else {
      openHtmlStatement();
    }
  };

  const modalTitle = summaryModalTitle(overview ? overview.title : "Stock Balance Report", reportMode);

  const dateHelpText = !overview
    ? "Shows live current stock for the selected filters."
    : singleDateMode
      ? "Shows the closing stock balance at the end of the selected date."
      : "Shows stock lines received in the selected period.";

  return (
    <>
      <SummaryReportModeButtons onOpen={handleOpen} />

      <Modal
        open={open}
        onClose={handleClose}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <Box sx={style} className="bg-black">
          <Box>
            <Grid container spacing={2.5}>
              <Grid item xs={12} my={2} display="flex" justifyContent="space-between">
                <Typography variant="h5" fontWeight="bold">
                  {modalTitle}
                </Typography>
              </Grid>
              {overview && loadingOption ? (
                <Grid item xs={12} display="flex" justifyContent="center">
                  <CircularProgress size={24} />
                </Grid>
              ) : overview && singleDateMode ? (
                <Grid item xs={12}>
                  <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "12px" }}>
                    As At Date
                  </Typography>
                  <TextField
                    type="date"
                    size="small"
                    fullWidth
                    value={asOfDate}
                    inputProps={{ max: todayIso() }}
                    onChange={(e) => {
                      setAsOfDate(e.target.value);
                      setDateError("");
                    }}
                  />
                </Grid>
              ) : overview ? (
                <>
                  <Grid item xs={12} lg={6}>
                    <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "12px" }}>
                      From Date
                    </Typography>
                    <TextField
                      type="date"
                      size="small"
                      fullWidth
                      value={fromDate}
                      onChange={(e) => {
                        setFromDate(e.target.value);
                        setDateError("");
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} lg={6}>
                    <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "12px" }}>
                      To Date
                    </Typography>
                    <TextField
                      type="date"
                      size="small"
                      fullWidth
                      value={toDate}
                      onChange={(e) => {
                        setToDate(e.target.value);
                        setDateError("");
                      }}
                    />
                  </Grid>
                </>
              ) : null}
              {dateError && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="error">
                    {dateError}
                  </Typography>
                </Grid>
              )}
              <Grid item xs={12}>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: overview ? -1 : 0 }}
                >
                  {dateHelpText}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <ReportFilterSelect
                  filterType="supplier"
                  value={supplierId}
                  selectedLabel={supplierId ? supplierName : "All"}
                  onChange={(id, label) => {
                    setSupplierId(id ?? 0);
                    setSupplierName(id ? label || ALL_LABELS.supplier : ALL_LABELS.supplier);
                    setItemId(0);
                    setItemName(ALL_LABELS.product);
                  }}
                  allowAll
                  label="Select Supplier"
                />
              </Grid>
              <Grid item xs={12} lg={6}>
                <ReportFilterSelect
                  filterType="category"
                  value={categoryId}
                  selectedLabel={categoryId ? categoryName : "All"}
                  onChange={(id, label) => {
                    setCategoryId(id ?? 0);
                    setCategoryName(id ? label || ALL_LABELS.category : ALL_LABELS.category);
                    setSubCategoryId(0);
                    setSubCategoryName(ALL_LABELS.subCategory);
                    setItemId(0);
                    setItemName(ALL_LABELS.product);
                  }}
                  allowAll
                  label="Select Category"
                />
              </Grid>
              <Grid item xs={12} lg={6}>
                <ReportFilterSelect
                  filterType="subCategory"
                  extraParams={{ categoryId: categoryId || undefined }}
                  value={subCategoryId}
                  selectedLabel={subCategoryId ? subCategoryName : "All"}
                  onChange={(id, label) => {
                    setSubCategoryId(id ?? 0);
                    setSubCategoryName(id ? label || ALL_LABELS.subCategory : ALL_LABELS.subCategory);
                    setItemId(0);
                    setItemName(ALL_LABELS.product);
                  }}
                  allowAll
                  label="Select Sub Category"
                />
              </Grid>
              <Grid item xs={12}>
                <ReportFilterSelect
                  filterType="item"
                  extraParams={{
                    supplierId: supplierId || undefined,
                    categoryId: categoryId || undefined,
                    subCategoryId: subCategoryId || undefined,
                  }}
                  value={itemId}
                  selectedLabel={itemId ? itemName : "All"}
                  onChange={(id, label) => {
                    setItemId(id ?? 0);
                    setItemName(id ? label || ALL_LABELS.product : ALL_LABELS.product);
                  }}
                  allowAll
                  label="Select Item"
                />
              </Grid>
              <Grid item xs={12} display="flex" justifyContent="space-between" sx={{ mt: 2 }}>
                <Button onClick={handleClose} variant="contained" color="error">
                  Close
                </Button>
                <Button
                  variant="contained"
                  aria-label="print"
                  size="small"
                  onClick={handleSubmit}
                  disabled={loadingOption}
                >
                  Submit
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Box>
      </Modal>
    </>
  );
}
