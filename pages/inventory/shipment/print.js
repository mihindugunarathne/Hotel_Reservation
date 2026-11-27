import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { format } from "date-fns";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import PrintIcon from "@mui/icons-material/Print";
import PrintExcelButton from "@/components/ReportTemplate/PrintExcelButton";
import BASE_URL from "Base/api";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import useLoggedUserCompanyLetterhead from "@/hooks/useLoggedUserCompanyLetterhead";
import PrintCompanyLogo from "@/components/UIElements/Print/PrintCompanyLogo";
import PrintPoweredByFooter from "@/components/UIElements/Print/PrintPoweredByFooter";

const FIRST_PAGE_ROW_LIMIT = 5;
const NEXT_PAGE_ROW_LIMIT = 10;
const VAT_RATE = 18;

const BELOW_TWENTY = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const integerToWords = (value) => {
  const num = Math.floor(Math.abs(Number(value) || 0));
  if (num < 20) return BELOW_TWENTY[num];
  if (num < 100) {
    return `${TENS[Math.floor(num / 10)]}${num % 10 ? ` ${BELOW_TWENTY[num % 10]}` : ""}`;
  }
  if (num < 1000) {
    return `${BELOW_TWENTY[Math.floor(num / 100)]} Hundred${num % 100 ? ` ${integerToWords(num % 100)}` : ""}`;
  }
  if (num < 1000000) {
    return `${integerToWords(Math.floor(num / 1000))} Thousand${num % 1000 ? ` ${integerToWords(num % 1000)}` : ""}`;
  }
  if (num < 1000000000) {
    return `${integerToWords(Math.floor(num / 1000000))} Million${num % 1000000 ? ` ${integerToWords(num % 1000000)}` : ""}`;
  }
  return String(num);
};

const amountInWords = (value) => {
  const amount = Math.abs(Number(value) || 0);
  const rupees = Math.floor(amount);
  const cents = Math.round((amount - rupees) * 100);
  const rupeeWords = `${integerToWords(rupees)} Rupee${rupees === 1 ? "" : "s"}`;
  if (!cents) return `${rupeeWords} Only`;
  return `${rupeeWords} and ${integerToWords(cents)} Cent${cents === 1 ? "" : "s"} Only`;
};

const invoiceLine = (item) => {
  const receivedQty = Number(item?.receivedQty ?? 0);
  const orderedQty = Number(item?.qty ?? 0);
  const quantity = receivedQty > 0 ? receivedQty : orderedQty;
  const priceWithVat = Number(item?.unitPrice ?? item?.supplierUnitPrice ?? 0);
  const unitPrice = priceWithVat / (1 + VAT_RATE / 100);
  const amountExcludingVat = quantity * unitPrice;
  return {
    reference: item?.purchaseOrderNo || item?.productCode || "",
    description: item?.productName || item?.productCode || "",
    quantity,
    unitPrice,
    amountExcludingVat,
    vatAmount: (amountExcludingVat * VAT_RATE) / 100,
  };
};

const formatDisplayDate = (value) => {
  if (!value) {
    return "-";
  }

  try {
    return format(new Date(value), "dd-MMM-yyyy");
  } catch (error) {
    return "-";
  }
};

const formatQty = (value) => {
  const numericValue = Number(value ?? 0);
  if (Number.isNaN(numericValue)) {
    return "0.00";
  }

  return numericValue.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const hasReceivedQty = (item) => {
  const qty = Number(item?.receivedQty ?? item?.ReceivedQty ?? 0);
  return !Number.isNaN(qty) && qty > 0;
};

const formatReceivedCost = (item, ...values) => {
  if (!hasReceivedQty(item)) {
    return formatAmount(0);
  }
  const value = values.find((entry) => entry != null && entry !== "");
  return formatAmount(value);
};

const formatAmount = (value) => {
  const numericValue = Number(value ?? 0);
  if (Number.isNaN(numericValue)) {
    return "0.00";
  }

  return numericValue.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const TAX_RATE = 18;

const getLineTaxAmount = (item) => {
  const unitPrice = Number(item?.unitPrice ?? item?.UnitPrice ?? 0);
  if (Number.isNaN(unitPrice)) {
    return 0;
  }
  return (unitPrice * TAX_RATE) / 100;
};

const shipmentTableGridSx = (showTax) => ({
  display: "grid",
  gridTemplateColumns: showTax
    ? {
        xs: "minmax(2.5rem, 0.9fr) minmax(3rem, 1.25fr) repeat(2, minmax(2.25rem, 0.65fr)) minmax(2.75rem, 0.72fr) minmax(2.4rem, 0.62fr) minmax(2.75rem, 0.72fr) minmax(2.85rem, 0.88fr) minmax(2.5rem, 0.72fr) minmax(2.5rem, 0.68fr)",
        sm: "minmax(3rem, 1fr) minmax(4rem, 1.45fr) repeat(2, minmax(2.75rem, 0.75fr)) minmax(3.25rem, 0.82fr) minmax(2.75rem, 0.7fr) minmax(3.25rem, 0.82fr) minmax(3.5rem, 1fr) minmax(2.75rem, 0.82fr) minmax(2.75rem, 0.78fr)",
      }
    : {
        xs: "minmax(2.5rem, 0.9fr) minmax(3rem, 1.25fr) repeat(2, minmax(2.25rem, 0.65fr)) minmax(2.75rem, 0.72fr) minmax(2.75rem, 0.72fr) minmax(2.85rem, 0.88fr) minmax(2.5rem, 0.72fr) minmax(2.5rem, 0.68fr)",
        sm: "minmax(3rem, 1fr) minmax(4rem, 1.45fr) repeat(2, minmax(2.75rem, 0.75fr)) minmax(3.25rem, 0.82fr) minmax(3.25rem, 0.82fr) minmax(3.5rem, 1fr) minmax(2.75rem, 0.82fr) minmax(2.75rem, 0.78fr)",
      },
  columnGap: { xs: "8px", sm: "12px" },
  alignItems: "start",
});

const shipmentHeaderCellSx = {
  fontSize: { xs: "0.48rem", sm: "0.68rem" },
  lineHeight: 1.25,
  whiteSpace: "normal",
  wordBreak: "break-word",
};

const shipmentBodyCellSx = {
  fontSize: { xs: "0.5rem", sm: "0.72rem" },
  lineHeight: 1.3,
};

const shipmentNumericCellSx = {
  ...shipmentBodyCellSx,
  textAlign: "right",
  whiteSpace: "nowrap",
};

const cellBorder = "1px solid #111";

const fieldLabelSx = {
  fontSize: "11px",
  lineHeight: 1.3,
  fontWeight: 500,
};

function TaxInvoiceSheet({ shipmentData, documentNumber, warehouseData, companyData, taxCompany, lineItems }) {
  const lines = (lineItems || []).map(invoiceLine);
  const totalValue = lines.reduce((sum, line) => sum + line.amountExcludingVat, 0);
  const vatAmount = (totalValue * VAT_RATE) / 100;
  const totalIncludingVat = totalValue + vatAmount;

  const supplierName = shipmentData?.supplierName || "-";
  const purchaserName = taxCompany?.companyName || taxCompany?.displayName || companyData?.name || warehouseData?.name || "-";
  const purchaserTin = taxCompany?.tinNumber || taxCompany?.taxNumber || "-";
  const companyAddress = [taxCompany?.address1, taxCompany?.address2, taxCompany?.address3].filter(Boolean).join(", ");
  const warehouseAddress = [warehouseData?.addressLine1, warehouseData?.addressLine2, warehouseData?.addressLine3].filter(Boolean).join(", ");
  const purchaserAddress = companyAddress || warehouseAddress || "-";
  const purchaserPhone = taxCompany?.mobileNo1 || warehouseData?.contactNumber || companyData?.contactNumber || "-";
  const placeOfSupply = shipmentData?.warehouseName || warehouseData?.name || "-";

  const boxSx = {
    border: cellBorder,
    p: "6px 8px",
    minHeight: 28,
  };

  return (
    <Box
      data-shipment-pdf-page="true"
      sx={{
        width: { xs: "100%", sm: "210mm" },
        minHeight: { xs: "auto", sm: "297mm" },
        margin: "0 auto",
        backgroundColor: "#fff",
        color: "#111",
        padding: "0.45in",
        boxSizing: "border-box",
        boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        fontFamily: "Arial, Helvetica, sans-serif",
        "@media print": {
          boxShadow: "none",
          margin: 0,
          padding: "0.4in",
        },
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "center", mb: 1.5 }}>
        <Box sx={{ border: "1px solid #111", px: 2, py: 0.5, fontWeight: 700, letterSpacing: 0.4 }}>
          TAX INVOICE
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", mb: "8px" }}>
        <Box sx={boxSx}>
          <Typography sx={fieldLabelSx}>Date of Invoice: {formatDisplayDate(shipmentData?.shipmentDate)}</Typography>
        </Box>
        <Box sx={boxSx}>
          <Typography sx={fieldLabelSx}>Tax Invoice No. : {shipmentData?.documentNo || documentNumber || "-"}</Typography>
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", mb: "8px" }}>
        <Box sx={{ ...boxSx, minHeight: 150 }}>
          <Typography sx={fieldLabelSx}>Supplier&apos;s TIN :</Typography>
          <Typography sx={{ ...fieldLabelSx, mt: 1 }}>Supplier&apos;s Name : {supplierName}</Typography>
          <Typography sx={{ ...fieldLabelSx, mt: 1 }}>Address :</Typography>
          <Typography sx={{ ...fieldLabelSx, mt: 4 }}>Telephone No.:*</Typography>
        </Box>
        <Box sx={{ ...boxSx, minHeight: 150 }}>
          <Typography sx={fieldLabelSx}>Purchaser&apos;s TIN : {purchaserTin}</Typography>
          <Typography sx={{ ...fieldLabelSx, mt: 1 }}>Purchaser&apos;s Name : {purchaserName}</Typography>
          <Typography sx={{ ...fieldLabelSx, mt: 1 }}>Address : {purchaserAddress}</Typography>
          <Typography sx={{ ...fieldLabelSx, mt: 4 }}>Telephone No.:* {purchaserPhone}</Typography>
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", mb: "8px" }}>
        <Box sx={boxSx}>
          <Typography sx={fieldLabelSx}>Date of Supply : {formatDisplayDate(shipmentData?.shipmentDate)}</Typography>
        </Box>
        <Box sx={boxSx}>
          <Typography sx={fieldLabelSx}>Place of Supply :* {placeOfSupply}</Typography>
        </Box>
      </Box>

      <Box sx={{ ...boxSx, mb: "8px", minHeight: 42 }}>
        <Typography sx={fieldLabelSx}>Additional Information if any:* {shipmentData?.remark || ""}</Typography>
      </Box>

      <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", mb: "8px", tableLayout: "fixed" }}>
        <Box component="thead">
          <Box component="tr">
            {["Reference*", "Description of Goods or Services", "Quantity", "Unit Price", "Amount Excluding VAT (Rs.)"].map((heading) => (
              <Box
                component="th"
                key={heading}
                sx={{ border: cellBorder, p: "6px 4px", fontSize: "11px", fontWeight: 700, textAlign: "center" }}
              >
                {heading}
              </Box>
            ))}
          </Box>
        </Box>
        <Box component="tbody">
          {lines.map((line, index) => (
              <Box component="tr" key={`tax-line-${index}`} sx={{ height: 28 }}>
                <Box component="td" sx={{ border: cellBorder, p: "4px", fontSize: "11px" }}>{line.reference}</Box>
                <Box component="td" sx={{ border: cellBorder, p: "4px", fontSize: "11px" }}>{line.description}</Box>
                <Box component="td" sx={{ border: cellBorder, p: "4px", fontSize: "11px", textAlign: "right" }}>
                  {formatQty(line.quantity)}
                </Box>
                <Box component="td" sx={{ border: cellBorder, p: "4px", fontSize: "11px", textAlign: "right" }}>
                  {formatAmount(line.unitPrice)}
                </Box>
                <Box component="td" sx={{ border: cellBorder, p: "4px", fontSize: "11px", textAlign: "right" }}>
                  {formatAmount(line.amountExcludingVat)}
                </Box>
              </Box>
            ))}
        </Box>
      </Box>

      {[
        ["Total Value of Supply:", formatAmount(totalValue)],
        [`VAT Amount (Total Value of Supply @ ${VAT_RATE}%):`, formatAmount(vatAmount)],
        ["Total Amount/consideration including VAT:", formatAmount(totalIncludingVat)],
      ].map(([label, value]) => (
        <Box key={label} sx={{ display: "grid", gridTemplateColumns: "1fr 180px", mb: "8px" }}>
          <Box sx={{ ...boxSx, borderRight: "none" }}>
            <Typography sx={fieldLabelSx}>{label}</Typography>
          </Box>
          <Box sx={{ ...boxSx, textAlign: "right" }}>
            <Typography sx={fieldLabelSx}>{value}</Typography>
          </Box>
        </Box>
      ))}

      <Box sx={{ ...boxSx, mb: "8px" }}>
        <Typography sx={fieldLabelSx}>Total Amount in words:* {amountInWords(totalIncludingVat)}</Typography>
      </Box>
      <Box sx={{ ...boxSx, mb: 2 }}>
        <Typography sx={fieldLabelSx}>Mode of Payment:*</Typography>
      </Box>

      <Typography sx={{ fontSize: "12px", mt: 1 }}>EOG 03-0219</Typography>
      <Box sx={{ borderBottom: "1px solid #111", mt: 2 }} />
    </Box>
  );
}

export default function ShipmentPrintPage() {
  const router = useRouter();
  const contentRef = useRef(null);
  const shipmentId = router.query.id;
  const documentNumber = router.query.documentNumber;
  const showTaxColumn =
    router.query.showTax === "1" || router.query.showTax === "true";
  const includeTax = router.query.includeTax === "true";

  const [shipmentData, setShipmentData] = useState(null);
  const [supplierTin, setSupplierTin] = useState("");
  const [warehouseData, setWarehouseData] = useState(null);
  const [loadingShipment, setLoadingShipment] = useState(true);
  const [sidebarLogo, setSidebarLogo] = useState("");
  const [taxCompany, setTaxCompany] = useState(null);

  const { companyData } = useLoggedUserCompanyLetterhead();

  useEffect(() => {
    if (!router.isReady || !shipmentId) {
      return;
    }

    const fetchShipment = async () => {
      try {
        setLoadingShipment(true);
        const token =
          typeof window !== "undefined" ? localStorage.getItem("token") : null;

        const response = await fetch(
          `${BASE_URL}/ShipmentNote/GetShipmentOrderById?id=${shipmentId}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );

        const data = await response.json().catch(() => null);

        if (response.ok && data?.result) {
          setShipmentData(data.result);
        } else {
          toast.error(data?.message || "Failed to load shipment.");
        }
      } catch (error) {
        console.error("Error fetching shipment:", error);
        toast.error("Failed to load shipment.");
      } finally {
        setLoadingShipment(false);
      }
    };

    fetchShipment();
  }, [shipmentId, router.isReady]);

  useEffect(() => {
    const supplierId = shipmentData?.supplierId ?? shipmentData?.SupplierId;
    if (!supplierId) {
      setSupplierTin("");
      return;
    }

    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      return;
    }

    const fetchSupplierTin = async () => {
      try {
        const response = await fetch(
          `${BASE_URL}/Supplier/GetSupplierByID?supplierId=${supplierId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        const data = await response.json().catch(() => null);
        const supplier = Array.isArray(data?.result) ? data.result[0] : data?.result;
        const tin =
          supplier?.tinNumber ||
          supplier?.TINNumber ||
          supplier?.tINNumber ||
          shipmentData?.supplierTinNumber ||
          shipmentData?.tinNumber ||
          "";
        setSupplierTin(tin);
      } catch (error) {
        console.error("Error fetching supplier TIN:", error);
        setSupplierTin("");
      }
    };

    fetchSupplierTin();
  }, [shipmentData]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const warehouseId =
      localStorage.getItem("warehouse") || shipmentData?.warehouseId;
    const token = localStorage.getItem("token");

    if (!warehouseId || !token) {
      return;
    }

    const fetchWarehouse = async () => {
      try {
        const response = await fetch(
          `${BASE_URL}/Warehouse/GetWarehouseById?Id=${warehouseId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json().catch(() => null);
        if (response.ok && data?.statusCode === 200) {
          setWarehouseData(data.result);
        }
      } catch (error) {
        console.error("Error fetching warehouse details:", error);
      }
    };

    fetchWarehouse();
  }, [shipmentData?.warehouseId]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const warehouse =
      localStorage.getItem("warehouse") || shipmentData?.warehouseId;
    const token = localStorage.getItem("token");

    if (!warehouse || !token) {
      return;
    }

    const fetchSidebarLogo = async () => {
      try {
        const response = await fetch(
          `${BASE_URL}/Company/GetCompanyLogoByWarehouseId?warehouseId=${warehouse}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch company logo");
        }

        const data = await response.json();
        setSidebarLogo(data.logoUrl || "");
      } catch (error) {
        console.error("Error fetching sidebar logo:", error);
        setSidebarLogo("");
      }
    };

    fetchSidebarLogo();
  }, [shipmentData?.warehouseId]);

  useEffect(() => {
    if (!includeTax || typeof window === "undefined") {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    const fetchTaxDetails = async () => {
      try {
        const response = await fetch(
          `${BASE_URL}/ShiftCompany/GetAllShiftCompanies?SkipCount=0&MaxResultCount=100&Search=null`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        const data = await response.json().catch(() => null);
        const items = data?.result?.items || [];
        const companyName = (companyData?.name || "").trim().toLowerCase();
        const matched =
          items.find(
            (company) =>
              companyName &&
              String(company.companyName || company.displayName || "")
                .trim()
                .toLowerCase() === companyName
          ) ||
          items.find((company) => company.taxNumber || company.tinNumber) ||
          items[0];

        setTaxCompany(matched || null);
      } catch (error) {
        console.error("Error fetching tax details:", error);
      }
    };

    fetchTaxDetails();
  }, [includeTax, companyData?.name]);

  const lineItems = shipmentData?.shipmentNoteLineDetails ?? [];
  const companyAddressLines = useMemo(
    () =>
      [
        warehouseData?.addressLine1,
        warehouseData?.addressLine2,
        warehouseData?.addressLine3,
      ].filter(Boolean),
    [warehouseData]
  );

  const companyContactLines = useMemo(() => {
    const lines = [];
    const phoneNumbers = [
      warehouseData?.contactNumber,
      warehouseData?.contactNumber2,
      warehouseData?.contactNumber3,
      companyData?.contactNumber,
    ].filter((value, index, arr) => value && arr.indexOf(value) === index);

    if (phoneNumbers.length > 0) {
      lines.push(phoneNumbers.join(" / "));
    }

    if (warehouseData?.email1) {
      lines.push(warehouseData.email1);
    }

    return lines;
  }, [companyData?.contactNumber, warehouseData]);

  const shipmentPages = useMemo(() => {
    if (lineItems.length === 0) {
      return [[]];
    }

    const pages = [];
    let startIndex = 0;
    pages.push(lineItems.slice(startIndex, startIndex + FIRST_PAGE_ROW_LIMIT));
    startIndex += FIRST_PAGE_ROW_LIMIT;

    while (startIndex < lineItems.length) {
      pages.push(lineItems.slice(startIndex, startIndex + NEXT_PAGE_ROW_LIMIT));
      startIndex += NEXT_PAGE_ROW_LIMIT;
    }

    return pages;
  }, [lineItems]);

  const grandTotal = useMemo(
    () =>
      lineItems.reduce(
        (sum, item) =>
          sum + (hasReceivedQty(item) ? Number(item.lineTotal ?? 0) : 0),
        0
      ),
    [lineItems]
  );

  const handleDownloadPDF = async () => {
    if (!contentRef.current) {
      return;
    }

    try {
      const pageElements = contentRef.current.querySelectorAll(
        '[data-shipment-pdf-page="true"]'
      );

      if (pageElements.length === 0) {
        toast.error("No printable pages found.");
        return;
      }

      const images = contentRef.current.querySelectorAll("img");
      await Promise.all(
        Array.from(images).map((img) => {
          if (img.complete) {
            return Promise.resolve();
          }

          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
            setTimeout(resolve, 2000);
          });
        })
      );

      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      });

      for (let index = 0; index < pageElements.length; index += 1) {
        const canvas = await html2canvas(pageElements[index], {
          scale: 2,
          useCORS: true,
          logging: false,
          allowTaint: true,
          backgroundColor: "#ffffff",
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.98);

        if (index > 0) {
          pdf.addPage();
        }

        pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
      }

      pdf.save(
        `Shipment_Note_${
          shipmentData?.documentNo || documentNumber || "document"
        }.pdf`
      );
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to download PDF. Please try again.");
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const currentDate = format(new Date(), "dd-MMM-yyyy");

  const renderTable = (items, isLastPage) => (
    <Box sx={{ mb: { xs: 2, sm: 3 }, borderTop: "2px solid #333", borderBottom: "2px solid #333" }}>
      <Box
        sx={{
          ...shipmentTableGridSx(showTaxColumn),
          padding: { xs: "6px 4px", sm: "10px 6px" },
          fontWeight: 600,
          borderBottom: "1px solid #333",
          color: "black",
        }}
      >
        <Box sx={shipmentHeaderCellSx}>PO No</Box>
        <Box sx={shipmentHeaderCellSx}>Product</Box>
        <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>Ordered Qty</Box>
        <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>Received Qty</Box>
        <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>Unit Price</Box>
        {showTaxColumn && (
          <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>TAX</Box>
        )}
        <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>Freight Duty</Box>
        <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>Overseas Transport Cost</Box>
        <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>Local Transport</Box>
        <Box sx={{ ...shipmentHeaderCellSx, textAlign: "right" }}>Total</Box>
      </Box>

      {items.length === 0 ? (
        <Box sx={{ padding: "16px" }}>
          <Typography sx={{ textAlign: "center", fontSize: { xs: "0.58rem", sm: "0.82rem" } }}>
            No items available
          </Typography>
        </Box>
      ) : (
        items.map((item, index) => (
          <Box
            key={item.id || `${item.productCode}-${index}`}
            sx={{
              ...shipmentTableGridSx(showTaxColumn),
              padding: { xs: "5px 4px", sm: "8px 6px" },
              borderBottom: index === items.length - 1 ? "none" : "1px solid #cfcfcf",
            }}
          >
            <Box sx={shipmentBodyCellSx}>{item.purchaseOrderNo || "-"}</Box>
            <Box sx={{ ...shipmentBodyCellSx, wordBreak: "break-word" }}>
              {item.productName || item.productCode || "-"}
            </Box>
            <Box sx={shipmentNumericCellSx}>{formatQty(item.qty)}</Box>
            <Box sx={shipmentNumericCellSx}>{formatQty(item.receivedQty)}</Box>
            <Box sx={shipmentNumericCellSx}>{formatAmount(item.unitPrice)}</Box>
            {showTaxColumn && (
              <Box sx={shipmentNumericCellSx}>{formatAmount(getLineTaxAmount(item))}</Box>
            )}
            <Box sx={shipmentNumericCellSx}>
              {formatReceivedCost(item, item.freightDutyCost)}
            </Box>
            <Box sx={shipmentNumericCellSx}>
              {formatReceivedCost(item, item.additionalCost, item.AdditionalCost)}
            </Box>
            <Box sx={shipmentNumericCellSx}>
              {formatReceivedCost(
                item,
                item.localTransportCost,
                item.LocalTransportCost
              )}
            </Box>
            <Box sx={{ ...shipmentNumericCellSx, fontWeight: 600 }}>
              {formatReceivedCost(item, item.lineTotal)}
            </Box>
          </Box>
        ))
      )}

      {isLastPage && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid #333", p: { xs: "8px 4px", sm: "10px 6px" } }}>
          <Box sx={{ width: { xs: "25%", sm: "18%" }, textAlign: "right", fontWeight: 700, fontSize: { xs: "0.56rem", sm: "0.84rem" } }}>
            {formatAmount(grandTotal)}
          </Box>
        </Box>
      )}
    </Box>
  );

  const renderPageContent = (items, pageIndex) => (
    <Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexDirection: "row",
          gap: { xs: 1.5, sm: 3 },
          mb: { xs: 2, sm: 3 },
          pb: 2,
        }}
      >
        <PrintCompanyLogo src={sidebarLogo} />
        <Box sx={{ flex: 1, textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: "1rem", sm: "1.25rem" }, lineHeight: 1.2 }}>
            {companyData?.name || warehouseData?.name || "Company"}
          </Typography>
          {companyAddressLines.map((line) => (
            <Typography key={line} sx={{ fontSize: { xs: "0.62rem", sm: "0.82rem" }, lineHeight: 1.3 }}>
              {line}
            </Typography>
          ))}
          {companyContactLines.map((line) => (
            <Typography key={line} sx={{ fontSize: { xs: "0.62rem", sm: "0.82rem" }, lineHeight: 1.3, fontWeight: 600 }}>
              {line}
            </Typography>
          ))}
        </Box>
      </Box>

      <Box sx={{ borderTop: "2px solid #333", borderBottom: "2px solid #333", py: 1, mb: 2 }}>
        <Typography sx={{ fontWeight: "bold", textAlign: "center", fontSize: { xs: "1rem", sm: "1.5rem" }, lineHeight: 1.2 }}>
          {pageIndex === 0 ? "SHIPMENT NOTE" : "SHIPMENT NOTE (CONT.)"}
        </Typography>
      </Box>

      {pageIndex === 0 && (
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            mb: { xs: 2, sm: 2.5 },
            flexDirection: { xs: "column", sm: "row" },
            gap: 4,
          }}
        >
          <Box sx={{ flex: 1 }}>
            {[
              ["Supplier", shipmentData?.supplierName || "-"],
              ["Supplier TIN Number", supplierTin || "-"],
              ["Warehouse", shipmentData?.warehouseName || warehouseData?.name || "-"],
            ].map(([label, value]) => (
              <Box key={label} sx={{ display: "grid", gridTemplateColumns: { xs: "148px 12px 1fr", sm: "180px 16px 1fr" }, alignItems: "start", mb: 1, columnGap: 1 }}>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: "0.62rem", sm: "0.86rem" } }}>{label}</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: "0.62rem", sm: "0.86rem" } }}>:</Typography>
                <Typography sx={{ fontSize: { xs: "0.62rem", sm: "0.86rem" } }}>{value}</Typography>
              </Box>
            ))}
          </Box>

          <Box sx={{ flex: 1 }}>
            {[
              ["Date", formatDisplayDate(shipmentData?.shipmentDate)],
              ["Document No", shipmentData?.documentNo || documentNumber || "-"],
            ].map(([label, value]) => (
              <Box key={label} sx={{ display: "grid", gridTemplateColumns: { xs: "120px 12px 1fr", sm: "130px 16px 1fr" }, alignItems: "start", mb: 1, columnGap: 1 }}>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: "0.62rem", sm: "0.86rem" } }}>{label}</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: { xs: "0.62rem", sm: "0.86rem" } }}>:</Typography>
                <Typography sx={{ fontSize: { xs: "0.62rem", sm: "0.86rem" } }}>{value}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {renderTable(items, pageIndex === shipmentPages.length - 1)}
      {pageIndex === shipmentPages.length - 1 && !showTaxColumn && (
        <Box sx={{ mt: 1.5 }}>
          <Typography sx={{ mt: 0.5, fontSize: { xs: "0.62rem", sm: "0.86rem" }, fontWeight: 600 }}>
            18% TAX is included.
          </Typography>
          <Box sx={{ borderBottom: "1px solid", borderColor: "grey.400", my: 0.75 }} />
          <Typography sx={{ color: "grey.600", fontWeight: 400, fontSize: { xs: "0.62rem", sm: "0.75rem" }, lineHeight: 1.4 }}>
            The unit prices and totals shown above already include VAT.
          </Typography>
        </Box>
      )}
    </Box>
  );

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        padding: { xs: 2, sm: 3, md: 4 },
        backgroundColor: "#f5f5f5",
        "@media print": {
          padding: 0,
          backgroundColor: "#fff",
        },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: "900px",
          backgroundColor: "white",
          borderRadius: 2,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
          paddingX: 2,
          display: "flex",
          flexDirection: "column",
          "@media print": {
            maxWidth: "100%",
            borderRadius: 0,
            boxShadow: "none",
            paddingX: 0,
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            width: "100%",
            marginBottom: 1,
            paddingBottom: 1,
            borderBottom: "2px solid #e0e0e0",
            flexDirection: { xs: "column", sm: "row" },
            gap: { xs: 2, sm: 0 },
            "@media print": {
              display: "none",
            },
          }}
          mt={5}
        >
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: { xs: "stretch", sm: "flex-end" }, gap: 1 }}>
            <Box display="flex" gap={1} flexWrap="wrap" justifyContent="flex-end">
              <Button variant="outlined" startIcon={<PrintIcon />} onClick={handlePrint} sx={{ textTransform: "none" }}>
                Print
              </Button>
              <PrintExcelButton
                contentRef={contentRef}
                downloadName={`Shipment_${shipmentData?.documentNo || documentNumber || "document"}`}
                disabled={loadingShipment || !shipmentData}
              />
              {/* <Button variant="outlined" startIcon={<PictureAsPdfIcon />} onClick={handleDownloadPDF} sx={{ textTransform: "none" }}>
                Download PDF
              </Button> */}
            </Box>
          </Box>
        </Box>

        <Box mb={5} ref={contentRef}>
          {loadingShipment ? (
            <Box
              sx={{
                width: { xs: "100%", sm: "210mm" },
                minHeight: { xs: "auto", sm: "297mm" },
                margin: "0 auto",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                backgroundColor: "#fff",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Loading shipment...
              </Typography>
            </Box>
          ) : shipmentData && includeTax ? (
            <TaxInvoiceSheet
              shipmentData={shipmentData}
              documentNumber={documentNumber}
              warehouseData={warehouseData}
              companyData={companyData}
              taxCompany={taxCompany}
              lineItems={lineItems}
            />
          ) : shipmentData ? (
            shipmentPages.map((items, pageIndex) => {
              const isLastPage = pageIndex === shipmentPages.length - 1;

              return (
                <Box
                  key={`shipment-page-${pageIndex}`}
                  data-shipment-pdf-page="true"
                  sx={{
                    width: { xs: "100%", sm: "210mm" },
                    minHeight: { xs: "auto", sm: "297mm" },
                    maxWidth: "100%",
                    margin: "0 auto",
                    marginBottom: { xs: 2, sm: isLastPage ? 0 : 4 },
                    position: "relative",
                    backgroundColor: "white",
                    padding: "0.5in",
                    boxSizing: "border-box",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                    display: "flex",
                    flexDirection: "column",
                    pageBreakAfter: isLastPage ? "auto" : "always",
                    breakAfter: isLastPage ? "auto" : "page",
                    "@media print": {
                      margin: 0,
                      marginBottom: 0,
                      boxShadow: "none",
                      padding: "0.5in",
                      boxSizing: "border-box",
                      pageBreakAfter: isLastPage ? "auto" : "always",
                      breakAfter: isLastPage ? "auto" : "page",
                    },
                  }}
                >
                  <Box sx={{ position: "relative", width: "100%", mx: "auto", boxSizing: "border-box", backgroundColor: "transparent", flex: 1 }}>
                    {renderPageContent(items, pageIndex)}
                  </Box>
                  <PrintPoweredByFooter />
                </Box>
              );
            })
          ) : (
            <Box
              sx={{
                width: { xs: "100%", sm: "210mm" },
                minHeight: { xs: "auto", sm: "297mm" },
                margin: "0 auto",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                backgroundColor: "#fff",
              }}
            >
              <Typography variant="body2" color="error">
                Failed to load shipment
              </Typography>
            </Box>
          )}
        </Box>

        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
      </Box>
    </Box>
  );
}
