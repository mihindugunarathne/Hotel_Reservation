import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import BASE_URL from "Base/api";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { formatDate, formatDateWithTime } from "@/components/utils/formatHelper";
import TemplatePrintFrame from "@/components/ReportTemplate/TemplatePrintFrame";
import useReportTemplate from "@/components/ReportTemplate/useReportTemplate";
import useTemplateLetterhead from "@/components/ReportTemplate/useTemplateLetterhead";
import { applyTemplate, escapeHtml } from "@/components/ReportTemplate/applyTemplate";

const REPORT_KEY = "SALESPERSONWISESALESSUMMARY";

const authHeaders = () => ({
  Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("token") : ""}`,
  "Content-Type": "application/json",
});

const getWarehouseId = () =>
  typeof window !== "undefined" ? localStorage.getItem("warehouse") : null;

const getCurrentUser = () =>
  typeof window !== "undefined" ? localStorage.getItem("name") || "—" : "—";

const formatAmount = (value) => {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) return "0.00";
  return numeric.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatPercent = (value) => {
  if (value == null || value === "") return "";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return "";
  return numeric.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const toFilterLabel = (value, allLabel) => {
  const text = value == null ? "" : String(value).trim();
  if (!text || text === "0" || text.toLowerCase() === "all") return allLabel;
  return text;
};

const pick = (row, camel, pascal) => row?.[camel] ?? row?.[pascal];

const amountCells = (cost, sale, profit, percent) =>
  `<td class="num">${escapeHtml(formatAmount(cost))}</td>
   <td class="num">${escapeHtml(formatAmount(sale))}</td>
   <td class="num">${escapeHtml(formatAmount(profit))}</td>
   <td class="num">${escapeHtml(formatPercent(percent))}</td>`;

const LABEL_COLSPAN = 5;

const sectionRow = (label) =>
  `<tr class="section"><td colspan="${LABEL_COLSPAN}">${escapeHtml(label)}</td><td></td><td></td><td></td><td></td></tr>`;

const totalRow = (label, node) =>
  `<tr class="total"><td colspan="${LABEL_COLSPAN}">${escapeHtml(label)}</td>${amountCells(
    pick(node, "costAmount", "CostAmount"),
    pick(node, "salesAmount", "SalesAmount"),
    pick(node, "profitAmount", "ProfitAmount"),
    pick(node, "profitPercent", "ProfitPercent")
  )}</tr>`;

const itemLabel = (item) => {
  const code = pick(item, "productCode", "ProductCode") || "";
  const name = pick(item, "productName", "ProductName") || "—";
  return code ? `${code} - ${name}` : name;
};

const personLabel = (person) => {
  const code = pick(person, "salesPersonCode", "SalesPersonCode") || "";
  const name = pick(person, "salesPersonName", "SalesPersonName") || "Unassigned";
  return code ? `${code} - ${name}` : name;
};

const buildLineItemsRows = (groups) => {
  if (!groups || groups.length === 0) {
    return `<tr><td colspan="9" style="text-align:center;padding:16px;">No sales found for the selected filters.</td></tr>`;
  }

  return groups
    .map((person, index) => {
      const suppliers = pick(person, "suppliers", "Suppliers") || [];
      const supplierHtml = suppliers
        .map((supplier) => {
          const supplierName = pick(supplier, "supplierName", "SupplierName") || "—";
          const categories = pick(supplier, "categories", "Categories") || [];
          const categoryHtml = categories
            .map((category) => {
              const categoryName = pick(category, "categoryName", "CategoryName") || "—";
              const subCategories = pick(category, "subCategories", "SubCategories") || [];
              const detail = subCategories
                .map((sub) => {
                  const subName = pick(sub, "subCategoryName", "SubCategoryName") || "—";
                  const items = pick(sub, "items", "Items") || [];
                  const itemRows = (items.length ? items : [null])
                    .map((item) => `<tr>
                    <td>${escapeHtml(personLabel(person))}</td>
                    <td>${escapeHtml(supplierName)}</td>
                    <td>${escapeHtml(categoryName)}</td>
                    <td>${escapeHtml(subName)}</td>
                    <td>${escapeHtml(item ? itemLabel(item) : "—")}</td>
                    ${amountCells(
                      item
                        ? pick(item, "costAmount", "CostAmount")
                        : pick(sub, "costAmount", "CostAmount"),
                      item
                        ? pick(item, "salesAmount", "SalesAmount")
                        : pick(sub, "salesAmount", "SalesAmount"),
                      item
                        ? pick(item, "profitAmount", "ProfitAmount")
                        : pick(sub, "profitAmount", "ProfitAmount"),
                      item
                        ? pick(item, "profitPercent", "ProfitPercent")
                        : pick(sub, "profitPercent", "ProfitPercent")
                    )}
                  </tr>`)
                    .join("\n");
                  return `${itemRows}\n${totalRow("Sub category total", sub)}`;
                })
                .join("\n");
              return `${detail}\n${totalRow("Category total", category)}`;
            })
            .join("\n");
          return `${sectionRow(`Supplier: ${supplierName}`)}\n${categoryHtml}\n${totalRow("Supplier total", supplier)}`;
        })
        .join("\n");
      const spacer = index > 0
        ? `<tr><td colspan="9" style="height:16px;border:none;background:#ffffff;"></td></tr>`
        : "";
      return `${spacer}${sectionRow(`Sales Person: ${personLabel(person)}`)}\n${supplierHtml}\n${totalRow("Sales person total", person)}`;
    })
    .join("\n");
};

export default function SalesPersonWiseSalesSummaryPrintPage() {
  const router = useRouter();
  const [report, setReport] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  const { templateHtml, loading: loadingTemplate } = useReportTemplate(REPORT_KEY);
  const { letterheadTokens, warehouseData } = useTemplateLetterhead();

  const fromDate = router.query.fromDate ? String(router.query.fromDate) : "";
  const toDate = router.query.toDate ? String(router.query.toDate) : "";
  const salesPersonId = Number(router.query.salesPersonId ?? 0) || 0;
  const supplierId = Number(router.query.supplierId ?? 0) || 0;
  const categoryId = Number(router.query.categoryId ?? 0) || 0;
  const subCategoryId = Number(router.query.subCategoryId ?? 0) || 0;
  const productId = Number(router.query.productId ?? 0) || 0;

  useEffect(() => {
    if (!router.isReady) return;

    const load = async () => {
      setLoadingData(true);
      const warehouseId = getWarehouseId();

      if (!warehouseId) {
        toast.error("Warehouse not found. Please sign in again.");
        setReport(null);
        setLoadingData(false);
        return;
      }

      if (!fromDate || !toDate) {
        toast.error("From Date and To Date are required.");
        setReport(null);
        setLoadingData(false);
        return;
      }

      if (toDate < fromDate) {
        toast.error("To date must be on or after From date.");
        setReport(null);
        setLoadingData(false);
        return;
      }

      try {
        const params = new URLSearchParams({
          fromDate,
          toDate,
          warehouseId: String(warehouseId),
          salesPersonId: String(salesPersonId),
          supplierId: String(supplierId),
          categoryId: String(categoryId),
          subCategoryId: String(subCategoryId),
          productId: String(productId),
        });

        const res = await fetch(`${BASE_URL}/SalesInvoice/GetSalesPersonWiseSalesSummary?${params}`, {
          method: "GET",
          headers: authHeaders(),
        });
        const json = await res.json().catch(() => null);

        if (!res.ok) {
          toast.error(json?.message || "Failed to load sales person wise sales summary.");
          setReport(null);
        } else {
          setReport(json?.result ?? json?.Result ?? null);
        }
      } catch (e) {
        console.error("[SalesPersonWiseSalesSummaryPrint] load failed", e);
        toast.error("Failed to load sales person wise sales summary.");
        setReport(null);
      } finally {
        setLoadingData(false);
      }
    };

    load();
  }, [router.isReady, fromDate, toDate, salesPersonId, supplierId, categoryId, subCategoryId, productId]);

  const groups = pick(report, "groups", "Groups") || [];
  const lineItemsRows = useMemo(() => buildLineItemsRows(groups), [groups]);

  const tokenMap = useMemo(
    () => ({
      ...letterheadTokens,
      generatedOn: formatDateWithTime(new Date()) || "—",
      warehouseName: pick(report, "warehouseName", "WarehouseName") || warehouseData?.name || "—",
      currentUser: getCurrentUser(),
      fromDate: fromDate ? formatDate(fromDate) || fromDate : "—",
      toDate: toDate ? formatDate(toDate) || toDate : "—",
      salesPersonFilter: toFilterLabel(router.query.salesPersonName, "All Sales Persons"),
      supplierFilter: toFilterLabel(router.query.supplierName, "All Suppliers"),
      categoryFilter: toFilterLabel(router.query.categoryName, "All Categories"),
      subCategoryFilter: toFilterLabel(router.query.subCategoryName, "All Sub Categories"),
      productFilter: toFilterLabel(router.query.productName, "All Items"),
      totalCost: formatAmount(pick(report, "totalCost", "TotalCost")),
      totalSales: formatAmount(pick(report, "totalSales", "TotalSales")),
      totalProfit: formatAmount(pick(report, "totalProfit", "TotalProfit")),
      totalProfitPercent: formatPercent(pick(report, "totalProfitPercent", "TotalProfitPercent")),
    }),
    [
      letterheadTokens,
      warehouseData?.name,
      report,
      fromDate,
      toDate,
      router.query.salesPersonName,
      router.query.supplierName,
      router.query.categoryName,
      router.query.subCategoryName,
      router.query.productName,
    ]
  );

  const finalHtml = useMemo(() => {
    if (!templateHtml || loadingData) return "";
    let html = applyTemplate(templateHtml, tokenMap, lineItemsRows);
    const head = `<thead><tr>
      <th>Sales Person</th>
      <th>Supplier</th>
      <th>Category</th>
      <th>Sub Category</th>
      <th>Item</th>
      <th class="num">Cost</th>
      <th class="num">Sale</th>
      <th class="num">Profit</th>
      <th class="num">Profit %</th>
    </tr></thead>`;
    const grand = `<tr class="grand"><td colspan="${LABEL_COLSPAN}">Grand total</td>${amountCells(
      pick(report, "totalCost", "TotalCost"),
      pick(report, "totalSales", "TotalSales"),
      pick(report, "totalProfit", "TotalProfit"),
      pick(report, "totalProfitPercent", "TotalProfitPercent")
    )}</tr>`;
    const headerGrand = `<div class="grand-header" style="display:flex;flex-wrap:wrap;gap:16px 28px;margin:0 0 14px;padding:10px 14px;background:#1b2a4a;color:#ffffff;font-size:12px;">
      <div><div style="opacity:.8;font-size:11px;">Grand Cost</div><div style="font-weight:700;font-size:14px;">${escapeHtml(formatAmount(pick(report, "totalCost", "TotalCost")))}</div></div>
      <div><div style="opacity:.8;font-size:11px;">Grand Sale</div><div style="font-weight:700;font-size:14px;">${escapeHtml(formatAmount(pick(report, "totalSales", "TotalSales")))}</div></div>
      <div><div style="opacity:.8;font-size:11px;">Grand Profit</div><div style="font-weight:700;font-size:14px;">${escapeHtml(formatAmount(pick(report, "totalProfit", "TotalProfit")))}</div></div>
      <div><div style="opacity:.8;font-size:11px;">Grand Profit %</div><div style="font-weight:700;font-size:14px;">${escapeHtml(formatPercent(pick(report, "totalProfitPercent", "TotalProfitPercent")) || "—")}</div></div>
    </div>`;
    if (/<div class="items"/i.test(html)) {
      html = html.replace(/<div class="items"/i, `${headerGrand}<div class="items"`);
    } else if (/<div class="doc-title"/i.test(html)) {
      html = html.replace(/(<div class="doc-title"[\s\S]*?<\/div>)/i, `$1${headerGrand}`);
    }
    if (/<thead[\s\S]*?<\/thead>/i.test(html)) {
      html = html.replace(/<thead[\s\S]*?<\/thead>/i, head);
    }
    if (/<tbody[\s\S]*?<\/tbody>/i.test(html)) {
      html = html.replace(/<tbody[\s\S]*?<\/tbody>/i, `<tbody>${lineItemsRows}${grand}</tbody>`);
    }
    return html;
  }, [templateHtml, loadingData, tokenMap, lineItemsRows, report]);

  return (
    <>
      <TemplatePrintFrame
        finalHtml={finalHtml}
        loading={loadingData || loadingTemplate}
        loadingText="Loading sales person wise sales summary…"
        errorText="No sales person wise sales summary available to print."
        downloadName={`SalesPersonWiseSalesSummary_${new Date().toISOString().slice(0, 10)}`}
        showDownloadPdf={false}
        showDownloadExcel
        autoExportExcel={String(router.query.exportExcel || "") === "1"}
      />
      <ToastContainer position="top-right" autoClose={3000} />
    </>
  );
}
