import { toast } from "react-toastify";
import BASE_URL from "Base/api";

export const PAY_SLIP_MAX_BYTES = 5 * 1024 * 1024;
export const PAY_SLIP_ACCEPT = ".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf";
const PAY_SLIP_MIME = new Set(["image/jpeg", "image/png", "application/pdf"]);
const PAY_SLIP_EXT = new Set(["jpg", "jpeg", "png", "pdf"]);

export function validatePaySlipFile(selected) {
  if (!selected) return "Pay slip file is required";
  const ext = String(selected.name || "")
    .split(".")
    .pop()
    ?.toLowerCase();
  const mimeOk = selected.type ? PAY_SLIP_MIME.has(selected.type) : false;
  const extOk = ext ? PAY_SLIP_EXT.has(ext) : false;
  if (!mimeOk && !extOk) {
    return "Pay slip must be a JPG, PNG, or PDF file";
  }
  if (selected.size > PAY_SLIP_MAX_BYTES) {
    return "Pay slip must be 5MB or smaller";
  }
  return null;
}

export async function uploadBookingPaySlip(file, hdr = {}) {
  const formData = new FormData();
  formData.append("file", file);
  try {
    const res = await fetch(`${BASE_URL}/HotelReservationBooking/UploadBookingPaySlip`, {
      method: "POST",
      headers: { ...hdr },
      body: formData,
    });
    const data = await res.json();
    const sc = data.statusCode ?? data.StatusCode;
    if (sc === 200 || sc === "SUCCESS") {
      const inner = data.result ?? data.Result;
      const url = inner?.url ?? inner?.Url;
      if (url) return url;
    }
    toast.error(data.message || data.Message || "Pay slip upload failed");
    return null;
  } catch (e) {
    toast.error(e.message || "Pay slip upload failed");
    return null;
  }
}