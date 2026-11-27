import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import BASE_URL from "Base/api";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { formatCurrency, formatDate, formatDateWithTime } from "@/components/utils/formatHelper";
import TemplatePrintFrame from "@/components/ReportTemplate/TemplatePrintFrame";
import useReportTemplate from "@/components/ReportTemplate/useReportTemplate";
import useTemplateLetterhead from "@/components/ReportTemplate/useTemplateLetterhead";
import { applyTemplate, escapeHtml } from "@/components/ReportTemplate/applyTemplate";

const REPORT_KEY = "GRNNOTESSUMMARY";
const SIMPLE_REPORT_KEY = "GRNNOTESSUMMARYSIMPLE";

const authHeaders = () => ({
  Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("token") : ""}`,
  "Content-Type": "application/json",
});

const getWarehouseId = () =>
  typeof window !== "undefined" ? localStorage.getItem("warehouse") : null;

const getCurrentUser = () =>
  typeof window !== "undefined" ? localStorage.getItem("name") || "—" : "—";

const formatQty = (value) => {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) return "0.00";
  return numeric.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatAmount = (value) => {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) return "0.00";
  return numeric.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const toFilterLabel = (value, allLabel) => {
  const text = value == null ? "" : String(value).trim();
  if (!text || text === "0" || text.toLowerCase() === "all") return allLabel;
  return text;
};

const EMPTY_LINE_ITEMS_HTML = `<tr><td colspan="8" style="text-align:center;padding:16px;">No goods received notes found for the selected filters.</td></tr>`;
const EMPTY_SIMPLE_LINE_ITEMS_HTML = `<tr><td colspan="8" style="text-align:center;padding:16px;">No goods received notes found for the selected filters.</td></tr>`;

const mapGrnNotesLine = (row) => {
  const grnDate = row.grnDate ?? row.GrnDate;
  return {
    grnDate: grnDate ? formatDate(grnDate) : "—",
    documentNo: row.documentNo ?? row.DocumentNo ?? "—",
    purchaseOrderNo: (row.purchaseOrderNo ?? row.PurchaseOrderNo) || "—",
    referenceNo: (row.referanceNo ?? row.ReferanceNo) || "—",
    supplierName: row.supplierName ?? row.SupplierName ?? "—",
    qty: formatQty(row.totalQty ?? row.TotalQty ?? 0),
    amount: formatAmount(row.totalAmount ?? row.TotalAmount ?? 0),
    remark: (row.remark ?? row.Remark) || "—",
  };
};

const buildLineItemsRows = (rows) => {
  if (!rows || rows.length === 0) return EMPTY_LINE_ITEMS_HTML;

  return rows
    .map((row) => {
      const t = mapGrnNotesLine(row);
      return `<tr>
        <td>${escapeHtml(t.grnDate)}</td>
        <td>${escapeHtml(t.documentNo)}</td>
        <td>${escapeHtml(t.purchaseOrderNo)}</td>
        <td>${escapeHtml(t.referenceNo)}</td>
        <td>${escapeHtml(t.supplierName)}</td>
        <td class="num">${escapeHtml(t.qty)}</td>
        <td class="num">${escapeHtml(t.amount)}</td>
        <td>${escapeHtml(t.remark)}</td>
      </tr>`;
    })
    .join("\n");
};

const buildLineTokenMaps = (rows) => (rows || []).map(mapGrnNotesLine);

const mapSimpleGrnLine = (row, index) => {
  const qtyIn = Number(row.qtyIn ?? row.QtyIn ?? 0);
  const freeQty = Number(row.freeQty ?? row.FreeQty ?? 0);
  const value = Number(row.value ?? row.Value ?? 0);
  const unitRate = Number(
    row.unitRate ?? row.UnitRate ?? (qtyIn === 0 ? 0 : value / qtyIn)
  );
  return {
    no: String(index + 1),
    itemCode: row.itemCode ?? row.ItemCode ?? "—",
    itemName: row.itemName ?? row.ItemName ?? "—",
    uom: row.uom ?? row.Uom ?? "—",
    unitRate: formatCurrency(unitRate),
    qtyIn: formatQty(qtyIn),
    freeQty: formatQty(freeQty),
    value: formatAmount(value),
    _qtyIn: qtyIn,
    _freeQty: freeQty,
    _value: value,
  };
};

const buildSimpleLineItemsRows = (rows) => {
  if (!rows || rows.length === 0) return EMPTY_SIMPLE_LINE_ITEMS_HTML;

  return rows
    .map(
      (row) => `<tr>
        <td>${escapeHtml(row.no)}</td>
        <td>${escapeHtml(row.itemCode)}</td>
        <td>${escapeHtml(row.itemName)}</td>
        <td>${escapeHtml(row.uom)}</td>
        <td class="num">${escapeHtml(row.unitRate)}</td>
        <td class="num">${escapeHtml(row.qtyIn)}</td>
        <td class="num">${escapeHtml(row.freeQty)}</td>
        <td class="num">${escapeHtml(row.value)}</td>
      </tr>`
    )
    .join("\n");
};

export default function GoodsReceivedNotesSummaryPrintPage() {
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const isSimple = String(router.query.layout || "") === "simple";
  const { templateHtml, loading: loadingTemplate } = useReportTemplate(
    isSimple ? SIMPLE_REPORT_KEY : REPORT_KEY
  );
  const { letterheadTokens, warehouseData } = useTemplateLetterhead();

  const fromDate = router.query.fromDate ? String(router.query.fromDate) : "";
  const toDate = router.query.toDate ? String(router.query.toDate) : "";
  const supplierId = Number(router.query.supplierId ?? 0) || 0;
  const categoryId = Number(router.query.categoryId ?? 0) || 0;
  const subCategoryId = Number(router.query.subCategoryId ?? 0) || 0;
  const productId = Number(router.query.productId ?? 0) || 0;
  const dateSource = String(router.query.dateSource || "stock").toLowerCase() === "grn" ? "grn" : "stock";

  useEffect(() => {
    if (!router.isReady) return;

    const load = async () => {
      setLoadingData(true);
      const warehouseId = getWarehouseId();

      if (!warehouseId) {
        toast.error("Warehouse not found. Please sign in again.");
        setRows([]);
        setLoadingData(false);
        return;
      }

      if (!fromDate || !toDate) {
        toast.error("From Date and To Date are required.");
        setRows([]);
        setLoadingData(false);
        return;
      }

      try {
        const params = new URLSearchParams({
          fromDate,
          toDate,
          warehouseId: String(warehouseId),
          supplierId: String(supplierId),
          categoryId: String(categoryId),
          subCategoryId: String(subCategoryId),
          productId: String(productId),
          dateSource,
        });

        const endpoint = isSimple
          ? "GetGoodsReceivedNotesSummaryByItem"
          : "GetGoodsReceivedNotesSummary";
        const res = await fetch(
          `${BASE_URL}/GoodReceivedNote/${endpoint}?${params}`,
          { method: "GET", headers: authHeaders() }
        );
        const json = await res.json().catch(() => null);

        if (!res.ok) {
          toast.error(json?.message || "Failed to load goods received notes summary.");
          setRows([]);
        } else {
          const result = json?.result ?? json?.Result ?? [];
          setRows(Array.isArray(result) ? result : []);
        }
      } catch (e) {
        console.error("[GoodsReceivedNotesSummaryPrint] load failed", e);
        toast.error("Failed to load goods received notes summary.");
        setRows([]);
      } finally {
        setLoadingData(false);
      }
    };

    load();
  }, [router.isReady, fromDate, toDate, supplierId, categoryId, subCategoryId, productId, dateSource, isSimple]);

  const simpleRows = useMemo(
    () => (isSimple ? rows.map((row, index) => mapSimpleGrnLine(row, index)) : []),
    [isSimple, rows]
  );

  const totals = useMemo(() => {
    if (isSimple) {
      return simpleRows.reduce(
        (acc, row) => {
          acc.qtyIn += row._qtyIn || 0;
          acc.freeQty += row._freeQty || 0;
          acc.value += row._value || 0;
          return acc;
        },
        { qtyIn: 0, freeQty: 0, value: 0, qty: 0, amount: 0 }
      );
    }
    return rows.reduce(
      (acc, row) => {
        acc.qty += Number(row.totalQty ?? row.TotalQty ?? 0) || 0;
        acc.amount += Number(row.totalAmount ?? row.TotalAmount ?? 0) || 0;
        return acc;
      },
      { qty: 0, amount: 0, qtyIn: 0, freeQty: 0, value: 0 }
    );
  }, [isSimple, rows, simpleRows]);

  const lineItemsRows = useMemo(
    () => (isSimple ? buildSimpleLineItemsRows(simpleRows) : buildLineItemsRows(rows)),
    [isSimple, rows, simpleRows]
  );

  const tokenMap = useMemo(
    () => ({
      ...letterheadTokens,
      generatedOn: formatDateWithTime(new Date()) || "—",
      warehouseName: warehouseData?.name || "—",
      currentUser: getCurrentUser(),
      fromDate: fromDate ? formatDate(fromDate) || fromDate : "—",
      toDate: toDate ? formatDate(toDate) || toDate : "—",
      dateBasis: dateSource === "stock" ? "Stock In Date" : "GRN/PO created Date",
      supplierFilter: toFilterLabel(router.query.supplierName, "All Suppliers"),
      categoryFilter: toFilterLabel(router.query.categoryName, "All Categories"),
      subCategoryFilter: toFilterLabel(router.query.subCategoryName, "All Sub Categories"),
      productFilter: toFilterLabel(router.query.productName, "All Items"),
      totalGrns: String(isSimple ? simpleRows.length : rows.length),
      totalQty: formatQty(totals.qty),
      totalAmount: formatAmount(totals.amount),
      totalQtyIn: formatQty(totals.qtyIn),
      totalFreeQty: formatQty(totals.freeQty),
      totalValue: formatAmount(totals.value),
    }),
    [
      letterheadTokens,
      warehouseData?.name,
      fromDate,
      toDate,
      dateSource,
      router.query.supplierName,
      router.query.categoryName,
      router.query.subCategoryName,
      router.query.productName,
      isSimple,
      rows.length,
      simpleRows.length,
      totals.qty,
      totals.amount,
      totals.qtyIn,
      totals.freeQty,
      totals.value,
    ]
  );

  const finalHtml = useMemo(() => {
    if (!templateHtml || loadingData) return "";
    const html = isSimple
      ? templateHtml.replaceAll("GRN Overview Report", "GRN Overview Summary Report")
      : templateHtml;
    return applyTemplate(html, tokenMap, lineItemsRows, {
      lineTokenMaps: isSimple ? simpleRows : buildLineTokenMaps(rows),
      emptyLineItemsHtml: isSimple ? EMPTY_SIMPLE_LINE_ITEMS_HTML : EMPTY_LINE_ITEMS_HTML,
    });
  }, [templateHtml, loadingData, tokenMap, lineItemsRows, rows, isSimple, simpleRows]);

  const isLoading = loadingData || loadingTemplate;
  const downloadName = `${isSimple ? "GoodsReceivedNotesSummarySimple" : "GoodsReceivedNotesSummary"}_${new Date().toISOString().slice(0, 10)}`;

  return (
    <>
      <TemplatePrintFrame
        finalHtml={finalHtml}
        loading={isLoading}
        loadingText={
          isSimple
            ? "Loading GRN overview summary report…"
            : "Loading goods received notes summary…"
        }
        errorText="No goods received notes summary available to print."
        downloadName={downloadName}
        showDownloadPdf={false}
        showDownloadExcel
        autoExportExcel={String(router.query.exportExcel || "") === "1"}
      />
      <ToastContainer position="top-right" autoClose={3000} />
    </>
  );
}
