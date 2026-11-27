import { toast } from "react-toastify";

/** Flatten Formik/Yup error objects into user-facing messages. */
export function flattenFormikErrors(errors) {
  const messages = [];
  if (!errors) return messages;
  if (typeof errors === "string") {
    messages.push(errors);
    return messages;
  }
  if (Array.isArray(errors)) {
    errors.forEach((item) => messages.push(...flattenFormikErrors(item)));
    return messages;
  }
  if (typeof errors === "object") {
    Object.values(errors).forEach((value) => {
      messages.push(...flattenFormikErrors(value));
    });
  }
  return messages.filter(Boolean);
}

export function buildReservationTouched(values, { includeMobile = false, includeHandover = false } = {}) {
  const touched = {
    CoupleNames: true,
    // Always validate contact phones when present (optional or required).
    CustomerMobileNo: true,
    LocalContactNo: true,
  };
  if (includeMobile) touched.CustomerMobileNo = true;
  if (includeHandover) touched.HandoverDay = true;
  touched.Events = (values?.Events || []).map(() => ({
    EventDate: true,
    EventSession: true,
    NoOfGuests: true,
  }));
  return touched;
}

/**
 * Mark required fields touched, toast every validation error, return whether form is valid.
 * Caller should only submit when this returns true (or still call handleSubmit to bump submitCount).
 */
export async function validateReservationForm(formik, options = {}) {
  const {
    includeMobile = false,
    includeHandover = false,
    collectExtraMessages,
  } = options;

  const touched = buildReservationTouched(formik.values, { includeMobile, includeHandover });
  await formik.setTouched(touched, false);

  const yupErrors = await formik.validateForm();
  formik.setErrors(yupErrors);

  const messages = [];
  if (typeof collectExtraMessages === "function") {
    messages.push(...(collectExtraMessages(formik.values) || []));
  }
  messages.push(...flattenFormikErrors(yupErrors));

  const unique = [...new Set(messages.map((m) => String(m).trim()).filter(Boolean))];
  if (unique.length) {
    unique.forEach((msg) => toast.error(msg));
    return false;
  }
  return true;
}
