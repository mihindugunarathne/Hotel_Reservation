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

const REPORT_KEY = "STOCKBALANCESTATEMENT";
const SIMPLE_REPORT_KEY = "STOCKBALANCESTATEMENTSIMPLE";
const DETAIL_REPORT_KEY = "STOCKBALANCESTATEMENTDETAIL";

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
  if (Number.isNaN(numeric)) return "0";
  return Number.isInteger(numeric)
    ? numeric.toLocaleString("en-US")
    : numeric.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const toFilterLabel = (value, allLabel) => {
  const text = value == null ? "" : String(value).trim();
  if (!text || text === "0" || text.toLowerCase() === "all") return allLabel;
  return text;
};

const EMPTY_LINE_ITEMS_HTML = `<tr><td colspan="14" style="text-align:center;padding:16px;">No stock balance lines found for the selected filters.</td></tr>`;
const EMPTY_SIMPLE_LINE_ITEMS_HTML = `<tr><td colspan="7" style="text-align:center;padding:16px;">No stock balance lines found for the selected filters.</td></tr>`;
const EMPTY_DETAIL_LINE_ITEMS_HTML = `<tr><td colspan="14" style="text-align:center;padding:16px;">No stock balance lines found for the selected filters.</td></tr>`;

const lineSellingPrice = (line) => Number(line.sellingPrice ?? line.SellingPrice ?? 0);

const blankDetailRow = (rowClass) => ({
  rowClass,
  no: "",
  itemCode: "",
  itemName: "",
  uom: "",
  categoryName: "",
  subCategoryName: "",
  supplierName: "",
  grnNumber: "",
  batchNumber: "",
  receivedDate: "",
  expiryDate: "",
  qty: "",
  costPrice: "",
  costValue: "",
  sellingPrice: "",
  sellingValue: "",
});

/** Item header, one row per batch, then an item total with the weighted average cost. */
const buildDetailRows = (lines) => {
  const groups = new Map();
  (lines || []).forEach((line) => {
    const productId = line.productId ?? line.ProductId ?? 0;
    if (!groups.has(productId)) groups.set(productId, []);
    groups.get(productId).push(line);
  });

  const sortedGroups = [...groups.values()].sort((a, b) =>
    String(a[0].productCode ?? a[0].ProductCode ?? "").localeCompare(
      String(b[0].productCode ?? b[0].ProductCode ?? ""),
      undefined,
      { numeric: true }
    )
  );

  const rows = [];
  const totals = { items: 0, batches: 0, qty: 0, value: 0, sellingValue: 0 };

  sortedGroups.forEach((group, index) => {
    const first = group[0];
    const uom = first.uom ?? first.UOM ?? "—";
    rows.push({
      ...blankDetailRow("item-header"),
      no: String(index + 1),
      itemCode: first.productCode ?? first.ProductCode ?? "—",
      itemName: first.productName ?? first.ProductName ?? "—",
      uom,
      categoryName: first.categoryName ?? first.CategoryName ?? "",
      subCategoryName: first.subCategoryName ?? first.SubCategoryName ?? "",
    });

    let itemQty = 0;
    let itemValue = 0;
    let itemSelling = 0;
    const ordered = [...group].sort(
      (a, b) => new Date(a.createdOn ?? a.CreatedOn ?? 0) - new Date(b.createdOn ?? b.CreatedOn ?? 0)
    );

    ordered.forEach((line) => {
      const qty = lineQty(line);
      const cost = lineUnitCost(line);
      const selling = lineSellingPrice(line);
      itemQty += qty;
      itemValue += qty * cost;
      itemSelling += qty * selling;
      const receivedOn = line.createdOn ?? line.CreatedOn;
      const expiry = line.expiryDate ?? line.ExpiryDate;
      rows.push({
        ...blankDetailRow("batch"),
        uom,
        categoryName: line.categoryName ?? line.CategoryName ?? "",
        subCategoryName: line.subCategoryName ?? line.SubCategoryName ?? "",
        supplierName: line.supplierName ?? line.SupplierName ?? "—",
        grnNumber: line.documentNumber ?? line.DocumentNumber ?? "—",
        batchNumber: line.batchNumber ?? line.BatchNumber ?? "—",
        receivedDate: receivedOn ? formatDate(receivedOn) : "—",
        expiryDate: expiry ? formatDate(expiry) : "—",
        qty: formatQty(qty),
        costPrice: formatCurrency(cost),
        costValue: formatCurrency(qty * cost),
        sellingPrice: formatCurrency(selling),
        sellingValue: formatCurrency(qty * selling),
      });
    });

    rows.push({
      ...blankDetailRow("item-total"),
      itemName: `Total - ${first.productName ?? first.ProductName ?? ""} (Avg Cost)`,
      batchNumber: `${ordered.length} batch${ordered.length === 1 ? "" : "es"}`,
      qty: formatQty(itemQty),
      costPrice: formatCurrency(itemQty === 0 ? 0 : itemValue / itemQty),
      costValue: formatCurrency(itemValue),
      sellingValue: formatCurrency(itemSelling),
    });

    totals.items += 1;
    totals.batches += ordered.length;
    totals.qty += itemQty;
    totals.value += itemValue;
    totals.sellingValue += itemSelling;
  });

  if (rows.length) {
    rows.push({
      ...blankDetailRow("grand-total"),
      itemName: "Grand Total",
      batchNumber: `${totals.batches} batch${totals.batches === 1 ? "" : "es"}`,
      qty: formatQty(totals.qty),
      costPrice: formatCurrency(totals.qty === 0 ? 0 : totals.value / totals.qty),
      costValue: formatCurrency(totals.value),
      sellingValue: formatCurrency(totals.sellingValue),
    });
  }

  return { rows, totals };
};

const buildDetailLineItemsRows = (rows) => {
  if (!rows || rows.length === 0) return EMPTY_DETAIL_LINE_ITEMS_HTML;
  return rows
    .map(
      (row) => `<tr class="${escapeHtml(row.rowClass)}">
        <td>${escapeHtml(row.no)}</td>
        <td>${escapeHtml(row.itemCode)}</td>
        <td>${escapeHtml(row.itemName)}</td>
        <td>${escapeHtml(row.uom)}</td>
        <td>${escapeHtml(row.supplierName)}</td>
        <td>${escapeHtml(row.grnNumber)}</td>
        <td>${escapeHtml(row.batchNumber)}</td>
        <td>${escapeHtml(row.receivedDate)}</td>
        <td>${escapeHtml(row.expiryDate)}</td>
        <td class="num">${escapeHtml(row.qty)}</td>
        <td class="num">${escapeHtml(row.costPrice)}</td>
        <td class="num">${escapeHtml(row.costValue)}</td>
        <td class="num">${escapeHtml(row.sellingPrice)}</td>
        <td class="num">${escapeHtml(row.sellingValue)}</td>
      </tr>`
    )
    .join("\n");
};

const todayIso = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

/** Closing time of the as-at date: now for today, end of day for earlier dates. */
const formatAsOfDateTime = (isoDate) => {
  if (!isoDate) return "—";
  if (isoDate >= todayIso()) return formatDateWithTime(new Date()) || isoDate;
  return `${formatDate(isoDate) || isoDate} 11:59 PM`;
};

const mapStockBalanceLine = (line) => {
  const qty = Number(line.bookBalanceQuantity ?? line.BookBalanceQuantity ?? 0);
  const unitCost = Number(
    line.costPrice ?? line.CostPrice ?? line.unitPrice ?? line.UnitPrice ?? 0
  );
  const sellingPrice = Number(line.sellingPrice ?? line.SellingPrice ?? 0);
  const totalCost = qty * unitCost;
  const totalSellingPrice = qty * sellingPrice;
  return {
    supplierName: line.supplierName ?? line.SupplierName ?? "—",
    categoryName: line.categoryName ?? line.CategoryName ?? "—",
    subCategoryName: line.subCategoryName ?? line.SubCategoryName ?? "—",
    itemCode: line.productCode ?? line.ProductCode ?? "—",
    itemName: line.productName ?? line.ProductName ?? "—",
    uom: line.uom ?? line.UOM ?? "—",
    grnNumber: line.documentNumber ?? line.DocumentNumber ?? "—",
    batchNumber: line.batchNumber ?? line.BatchNumber ?? "—",
    expiryDate:
      line.expiryDate || line.ExpiryDate
        ? formatDate(line.expiryDate ?? line.ExpiryDate)
        : "—",
    qty: formatQty(qty),
    unitCost: formatCurrency(unitCost),
    totalCost: formatCurrency(totalCost),
    sellingPrice: formatCurrency(sellingPrice),
    totalSellingPrice: formatCurrency(totalSellingPrice),
  };
};

const buildLineItemsRows = (lines) => {
  if (!lines || lines.length === 0) return EMPTY_LINE_ITEMS_HTML;

  return lines
    .map((line) => {
      const t = mapStockBalanceLine(line);
      return `<tr>
        <td>${escapeHtml(t.supplierName)}</td>
        <td>${escapeHtml(t.categoryName)}</td>
        <td>${escapeHtml(t.subCategoryName)}</td>
        <td>${escapeHtml(t.itemCode)}</td>
        <td>${escapeHtml(t.itemName)}</td>
        <td>${escapeHtml(t.uom)}</td>
        <td>${escapeHtml(t.grnNumber)}</td>
        <td>${escapeHtml(t.batchNumber)}</td>
        <td>${escapeHtml(t.expiryDate)}</td>
        <td class="num">${escapeHtml(t.qty)}</td>
        <td class="num">${escapeHtml(t.unitCost)}</td>
        <td class="num">${escapeHtml(t.totalCost)}</td>
        <td class="num">${escapeHtml(t.sellingPrice)}</td>
        <td class="num">${escapeHtml(t.totalSellingPrice)}</td>
      </tr>`;
    })
    .join("\n");
};

const buildLineTokenMaps = (lines) => (lines || []).map(mapStockBalanceLine);

const lineUnitCost = (line) =>
  Number(line.costPrice ?? line.CostPrice ?? line.unitPrice ?? line.UnitPrice ?? 0);

const lineQty = (line) => Number(line.bookBalanceQuantity ?? line.BookBalanceQuantity ?? 0);

const groupSimpleStockLines = (lines) => {
  const groups = new Map();

  (lines || []).forEach((line) => {
    const productId = line.productId ?? line.ProductId ?? 0;
    const itemCode = line.productCode ?? line.ProductCode ?? "—";
    const itemName = line.productName ?? line.ProductName ?? "—";
    const uom = line.uom ?? line.UOM ?? "—";
    const unitCost = lineUnitCost(line);
    const key = `${productId}|${itemCode}|${uom}|${unitCost}`;
    const qty = lineQty(line);
    const existing = groups.get(key);

    if (existing) {
      existing.qty += qty;
      return;
    }

    groups.set(key, { itemCode, itemName, uom, unitCost, qty });
  });

  return [...groups.values()]
    .sort(
      (a, b) =>
        String(a.itemCode).localeCompare(String(b.itemCode), undefined, { numeric: true }) ||
        a.unitCost - b.unitCost
    )
    .map((row, index) => ({
      no: String(index + 1),
      itemCode: row.itemCode,
      itemName: row.itemName,
      uom: row.uom,
      unitRate: formatCurrency(row.unitCost),
      qty: formatQty(row.qty),
      value: formatCurrency(row.qty * row.unitCost),
    }));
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
        <td class="num">${escapeHtml(row.qty)}</td>
        <td class="num">${escapeHtml(row.value)}</td>
      </tr>`
    )
    .join("\n");
};

export default function StockBalanceStatementPrintPage() {
  const router = useRouter();
  const [lines, setLines] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const layout = String(router.query.layout || "");
  const isSimple = layout === "simple";
  const isDetail = layout === "detail";
  const { templateHtml, loading: loadingTemplate } = useReportTemplate(
    isDetail ? DETAIL_REPORT_KEY : isSimple ? SIMPLE_REPORT_KEY : REPORT_KEY
  );
  const { letterheadTokens, warehouseData } = useTemplateLetterhead();

  const supplierId = Number(router.query.supplierId ?? 0) || 0;
  const categoryId = Number(router.query.categoryId ?? 0) || 0;
  const subCategoryId = Number(router.query.subCategoryId ?? 0) || 0;
  const productId = Number(router.query.productId ?? 0) || 0;
  const fromDate = typeof router.query.fromDate === "string" ? router.query.fromDate : "";
  const toDate = typeof router.query.toDate === "string" ? router.query.toDate : "";
  const asOfDate = typeof router.query.asOfDate === "string" ? router.query.asOfDate : "";

  useEffect(() => {
    if (!router.isReady) return;

    const load = async () => {
      setLoadingData(true);
      const warehouseId = getWarehouseId();

      if (!warehouseId) {
        toast.error("Warehouse not found. Please sign in again.");
        setLines([]);
        setLoadingData(false);
        return;
      }

      try {
        const params = new URLSearchParams({
          warehouseId: String(warehouseId),
          supplierId: String(supplierId),
          categoryId: String(categoryId),
          subCategoryId: String(subCategoryId),
          productId: String(productId),
        });
        if (asOfDate) {
          params.set("asOfDate", asOfDate);
        } else {
          if (fromDate) params.set("fromDate", fromDate);
          if (toDate) params.set("toDate", toDate);
        }

        const res = await fetch(`${BASE_URL}/StockBalance/GetStockBalanceStatement?${params}`, {
          method: "GET",
          headers: authHeaders(),
        });
        const json = await res.json().catch(() => null);

        if (!res.ok) {
          toast.error(json?.message || "Failed to load stock balance statement.");
          setLines([]);
        } else {
          const result = json?.result;
          setLines(Array.isArray(result) ? result : result?.items ?? []);
        }
      } catch (e) {
        console.error("[StockBalanceStatementPrint] load failed", e);
        toast.error("Failed to load stock balance statement.");
        setLines([]);
      } finally {
        setLoadingData(false);
      }
    };

    load();
  }, [router.isReady, supplierId, categoryId, subCategoryId, productId, fromDate, toDate, asOfDate]);

  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        const qty = Number(line.bookBalanceQuantity ?? line.BookBalanceQuantity ?? 0);
        const unitCost = Number(line.costPrice ?? line.CostPrice ?? line.unitPrice ?? line.UnitPrice ?? 0);
        acc.qty += qty;
        acc.value += qty * unitCost;
        return acc;
      },
      { qty: 0, value: 0 }
    );
  }, [lines]);

  const simpleRows = useMemo(
    () => (isSimple ? groupSimpleStockLines(lines) : []),
    [isSimple, lines]
  );

  const detail = useMemo(
    () => (isDetail ? buildDetailRows(lines) : { rows: [], totals: null }),
    [isDetail, lines]
  );

  const lineItemsRows = useMemo(() => {
    if (isDetail) return buildDetailLineItemsRows(detail.rows);
    if (isSimple) return buildSimpleLineItemsRows(simpleRows);
    return buildLineItemsRows(lines);
  }, [isDetail, isSimple, detail.rows, lines, simpleRows]);

  const tokenMap = useMemo(() => {
    const hasPeriod = Boolean(fromDate || toDate);
    const fromLabel = fromDate ? formatDate(fromDate) || fromDate : "All";
    const toLabel = toDate ? formatDate(toDate) || toDate : "All";
    const asOfLabel = asOfDate ? formatDate(asOfDate) || asOfDate : "";
    const asOfDateTime = asOfDate ? formatAsOfDateTime(asOfDate) : "";
    const liveStock = !asOfDate && !hasPeriod;
    return {
      ...letterheadTokens,
      generatedOn: formatDateWithTime(new Date()) || "—",
      warehouseName: warehouseData?.name || "—",
      currentUser: getCurrentUser(),
      fromDate: asOfDate ? asOfLabel : liveStock ? "Current" : fromLabel,
      toDate: asOfDate ? asOfLabel : liveStock ? "Current" : toLabel,
      asOfDate: asOfLabel || "—",
      asOfDateTime: asOfDateTime || "—",
      dateFilterLabel: asOfDate ? "As At" : liveStock ? "Stock" : "Period",
      dateFilterValue: asOfDate
        ? asOfDateTime
        : liveStock
          ? "Live / current stock"
          : `${fromLabel} to ${toLabel}`,
      supplierFilter: toFilterLabel(router.query.supplierName, "All Suppliers"),
      categoryFilter: toFilterLabel(router.query.categoryName, "All Categories"),
      subCategoryFilter: toFilterLabel(router.query.subCategoryName, "All Sub Categories"),
      productFilter: toFilterLabel(router.query.productName, "All Items"),
      totalQty: formatQty(totals.qty),
      totalValue: formatCurrency(totals.value),
      totalItems: String(detail.totals?.items ?? simpleRows.length ?? 0),
      totalBatches: String(detail.totals?.batches ?? lines.length),
      totalSellingValue: formatCurrency(detail.totals?.sellingValue ?? 0),
    };
  }, [
    letterheadTokens,
    warehouseData?.name,
    fromDate,
    toDate,
    asOfDate,
    router.query.supplierName,
    router.query.categoryName,
    router.query.subCategoryName,
    router.query.productName,
    totals.qty,
    totals.value,
    detail.totals,
    simpleRows.length,
    lines.length,
  ]);

  const finalHtml = useMemo(() => {
    if (!templateHtml || loadingData) return "";
    let lineTokenMaps = buildLineTokenMaps(lines);
    let emptyLineItemsHtml = EMPTY_LINE_ITEMS_HTML;
    if (isDetail) {
      lineTokenMaps = detail.rows;
      emptyLineItemsHtml = EMPTY_DETAIL_LINE_ITEMS_HTML;
    } else if (isSimple) {
      lineTokenMaps = simpleRows;
      emptyLineItemsHtml = EMPTY_SIMPLE_LINE_ITEMS_HTML;
    }
    const html = isSimple
      ? templateHtml.replace(/Stock Balance Overview Report/g, "Stock Balance Overview Summary Report")
      : templateHtml;
    return applyTemplate(html, tokenMap, lineItemsRows, { lineTokenMaps, emptyLineItemsHtml });
  }, [templateHtml, loadingData, tokenMap, lineItemsRows, lines, isSimple, isDetail, simpleRows, detail.rows]);

  const isLoading = loadingData || loadingTemplate;
  const downloadBase = isDetail
    ? "StockBalanceOverviewDetail"
    : isSimple
      ? "StockBalanceOverviewSummary"
      : "StockBalanceStatement";
  const downloadName = `${downloadBase}_${asOfDate || new Date().toISOString().slice(0, 10)}`;

  return (
    <>
      <TemplatePrintFrame
        finalHtml={finalHtml}
        loading={isLoading}
        loadingText={
          isDetail
            ? "Loading stock balance overview detail report…"
            : isSimple
              ? "Loading stock balance overview summary report…"
              : "Loading stock balance statement…"
        }
        errorText="No stock balance statement available to print."
        downloadName={downloadName}
        showDownloadPdf={false}
        showDownloadExcel
        autoExportExcel={String(router.query.exportExcel || "") === "1"}
      />
      <ToastContainer position="top-right" autoClose={3000} />
    </>
  );
}
