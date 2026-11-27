import React, { useState } from "react";
import { Button, Grid, TextField, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Modal from "@mui/material/Modal";
import "react-toastify/dist/ReactToastify.css";
import SummaryReportModeButtons, {
  REPORT_MODE,
  openSummaryHtmlReport,
  summaryModalTitle,
} from "@/components/UIElements/Modal/Reports/Summery/SummaryReportModeButtons";
import ReportFilterSelect from "@/components/utils/ReportFilterSelect";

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
  salesPerson: "All Sales Persons",
  supplier: "All Suppliers",
  category: "All Categories",
  subCategory: "All Sub Categories",
  product: "All Items",
};

export default function SalesPersonWiseSalesSummaryReport() {
  const [open, setOpen] = useState(false);
  const [reportMode, setReportMode] = useState(REPORT_MODE.DEFAULT);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [dateError, setDateError] = useState("");
  const [salesPersonId, setSalesPersonId] = useState(0);
  const [salesPersonName, setSalesPersonName] = useState(ALL_LABELS.salesPerson);
  const [supplierId, setSupplierId] = useState(0);
  const [supplierName, setSupplierName] = useState(ALL_LABELS.supplier);
  const [categoryId, setCategoryId] = useState(0);
  const [categoryName, setCategoryName] = useState(ALL_LABELS.category);
  const [subCategoryId, setSubCategoryId] = useState(0);
  const [subCategoryName, setSubCategoryName] = useState(ALL_LABELS.subCategory);
  const [itemId, setItemId] = useState(0);
  const [itemName, setItemName] = useState(ALL_LABELS.product);

  const clearItem = () => {
    setItemId(0);
    setItemName(ALL_LABELS.product);
  };

  const resetFilters = () => {
    setFromDate("");
    setToDate("");
    setDateError("");
    setSalesPersonId(0);
    setSalesPersonName(ALL_LABELS.salesPerson);
    setSupplierId(0);
    setSupplierName(ALL_LABELS.supplier);
    setCategoryId(0);
    setCategoryName(ALL_LABELS.category);
    setSubCategoryId(0);
    setSubCategoryName(ALL_LABELS.subCategory);
    setItemId(0);
    setItemName(ALL_LABELS.product);
  };

  const handleOpen = (mode) => {
    setReportMode(mode);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    resetFilters();
  };

  const handleSubmit = () => {
    if (!fromDate || !toDate) return;
    if (toDate < fromDate) {
      setDateError("To date must be on or after From date.");
      return;
    }
    setDateError("");
    const params = new URLSearchParams({
      fromDate,
      toDate,
      salesPersonId: String(salesPersonId || 0),
      supplierId: String(supplierId || 0),
      categoryId: String(categoryId || 0),
      subCategoryId: String(subCategoryId || 0),
      productId: String(itemId || 0),
      salesPersonName,
      supplierName,
      categoryName,
      subCategoryName,
      productName: itemName,
    });
    openSummaryHtmlReport(
      "/reports/sales-person-wise-sales-summary/print",
      params,
      reportMode === REPORT_MODE.EXCEL
    );
  };

  const canSubmit = Boolean(fromDate && toDate);
  const modalTitle = summaryModalTitle("Sales Person Wise Sales Summary Report", reportMode);
  const salesPersonFilterType = supplierId ? "salesPerson" : "salesPersonAll";

  return (
    <>
      <SummaryReportModeButtons onOpen={handleOpen} hideCustom />

      <Modal open={open} onClose={handleClose}>
        <Box sx={style} className="bg-black">
          <Grid container spacing={1}>
            <Grid item xs={12} my={2}>
              <Typography variant="h5" fontWeight="bold">{modalTitle}</Typography>
            </Grid>
            <Grid item xs={12} lg={6}>
              <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "12px" }}>From</Typography>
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
              <Typography sx={{ fontWeight: "500", fontSize: "14px", mb: "12px" }}>To</Typography>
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
            {dateError ? (
              <Grid item xs={12}>
                <Typography color="error" sx={{ fontSize: "13px" }}>{dateError}</Typography>
              </Grid>
            ) : null}
            <Grid item xs={12}>
              <ReportFilterSelect
                filterType="supplier"
                value={supplierId}
                selectedLabel={supplierId ? supplierName : "All"}
                onChange={(id, label) => {
                  setSupplierId(id ?? 0);
                  setSupplierName(id ? label || ALL_LABELS.supplier : ALL_LABELS.supplier);
                  setSalesPersonId(0);
                  setSalesPersonName(ALL_LABELS.salesPerson);
                  clearItem();
                }}
                allowAll
                label="Select Supplier"
              />
            </Grid>
            <Grid item xs={12}>
              <ReportFilterSelect
                key={`${salesPersonFilterType}-${supplierId || 0}`}
                filterType={salesPersonFilterType}
                extraParams={supplierId ? { supplierId } : {}}
                value={salesPersonId}
                selectedLabel={salesPersonId ? salesPersonName : "All"}
                onChange={(id, label) => {
                  setSalesPersonId(id ?? 0);
                  setSalesPersonName(id ? label || ALL_LABELS.salesPerson : ALL_LABELS.salesPerson);
                }}
                allowAll
                label="Select Sales Person"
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
                  clearItem();
                }}
                allowAll
                label="Select Category"
              />
            </Grid>
            <Grid item xs={12} lg={6}>
              <ReportFilterSelect
                key={`sub-${categoryId || 0}`}
                filterType="subCategory"
                extraParams={{ categoryId: categoryId || undefined }}
                value={subCategoryId}
                selectedLabel={subCategoryId ? subCategoryName : "All"}
                onChange={(id, label) => {
                  setSubCategoryId(id ?? 0);
                  setSubCategoryName(id ? label || ALL_LABELS.subCategory : ALL_LABELS.subCategory);
                  clearItem();
                }}
                allowAll
                label="Select Sub Category"
              />
            </Grid>
            <Grid item xs={12}>
              <ReportFilterSelect
                key={`item-${supplierId || 0}-${categoryId || 0}-${subCategoryId || 0}`}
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
            <Grid item xs={12} display="flex" justifyContent="space-between" mt={2}>
              <Button onClick={handleClose} variant="contained" color="error">Close</Button>
              <Button variant="contained" size="small" onClick={handleSubmit} disabled={!canSubmit}>Submit</Button>
            </Grid>
          </Grid>
        </Box>
      </Modal>
    </>
  );
}
