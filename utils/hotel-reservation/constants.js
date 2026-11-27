export const MODULE_DISPLAY_NAME = "Hotel Reservation";

/** sessionStorage key when transferring price quote → new booking */
export const QUOTE_DRAFT_STORAGE_KEY = "hotelReservationQuoteDraft";

export const CATEGORY = {
  dashboard: 360,
  propertyType: 354,
  roomType: 355,
  meal: 356,
  mealPlan: 357,
  property: 358,
  pricePreview: 359,
  booking: 361,
  roomServiceMenu: 362,
  guest: 363,
  roomServiceOrder: 364,
  stayPackage: 365,
  amenity: 366,
};

export const ROOM_SERVICE_ORDER_STATUS = {
  Received: 1,
  Preparing: 2,
  OutForDelivery: 3,
  Delivered: 4,
  Rejected: 5,
  Cancelled: 6,
};

export const ROOM_SERVICE_ORDER_STATUS_LABEL = {
  1: "Received",
  2: "Preparing",
  3: "Out for delivery",
  4: "Delivered",
  5: "Rejected",
  6: "Cancelled",
};

export const ROOM_SERVICE_ORDER_STATUS_COLOR = {
  1: "info",
  2: "warning",
  3: "primary",
  4: "success",
  5: "error",
  6: "default",
};

export const BOOKING_STATUS = {
  Draft: 1,
  Confirmed: 2,
  CheckedIn: 3,
  CheckedOut: 4,
  Cancelled: 5,
};

export const BOOKING_STATUS_LABEL = {
  1: "Draft",
  2: "Confirmed",
  3: "Checked in",
  4: "Checked out",
  5: "Cancelled",
};

export const RATE_UNIT = {
  Hourly: 1,
  Daily: 2,
  MultiDay: 3,
  Monthly: 4,
};

export const RATE_UNIT_LABEL = {
  1: "Hourly",
  2: "Daily",
  3: "Multi-day",
  4: "Monthly",
};

export const PRICING_MODE = {
  SumOfRooms: 1,
  Fixed: 2,
};

export const PRICING_BASIS = {
  Hour: 1,
  Night: 2,
  Month: 3,
};

export const PRICING_SCOPE = {
  WholeProperty: 1,
  RoomStay: 2,
};

export const BOOKING_KIND = {
  WholeProperty: 1,
  RoomStay: 2,
  WholeUnit: 3,
};

export const BOOKING_KIND_LABEL = {
  1: "Whole property",
  2: "Individual rooms",
  3: "Entire unit",
};

export const BOOKING_ACTION = {
  Confirm: 1,
  CheckIn: 2,
  CheckOut: 3,
  Cancel: 4,
  ReturnToDraft: 5,
};

export const SETTLEMENT_STATUS = {
  Unpaid: 1,
  Partial: 2,
  Paid: 3,
};

export const SETTLEMENT_STATUS_LABEL = {
  1: "Unpaid",
  2: "Partially paid",
  3: "Paid",
};

export const PAYMENT_RECORD_STATUS = {
  Posted: 1,
  Voided: 2,
};

export const PAYMENT_RECORD_STATUS_LABEL = {
  1: "Posted",
  2: "Voided",
};

export const PAYMENT_METHOD = {
  Cash: 1,
  Card: 2,
  BankTransfer: 3,
  Cheque: 4,
};

export const PAYMENT_METHOD_LABEL = {
  1: "Cash",
  2: "Card (external)",
  3: "Bank transfer",
  4: "Cheque",
};

export const ROOM_STAY_STATUS = {
  Pending: 1,
  CheckedIn: 2,
  CheckedOut: 3,
};

export const ROOM_STAY_STATUS_LABEL = {
  1: "Pending",
  2: "Checked in",
  3: "Checked out",
};

export const RATE_KIND = {
  Standard: 1,
  Special: 2,
};

export const RATE_KIND_LABEL = {
  1: "Standard (base)",
  2: "Special (date range)",
};

export const HOUSEKEEPING_STATE = {
  Dirty: 1,
  Cleaning: 2,
  Ready: 3,
};

export const HOUSEKEEPING_STATE_LABEL = {
  1: "Dirty",
  2: "Cleaning",
  3: "Ready",
};

export const HOUSEKEEPING_STATE_COLOR = {
  1: "error",
  2: "warning",
  3: "success",
};

export const OCCUPATION_MODE = {
  Nightly: 1,
  StayPackage: 2,
};

export const STAY_PACKAGE_SCOPE = {
  IndividualRoom: 1,
  WholeProperty: 2,
  WholeUnit: 3,
};

export const AMENITY_APPLIES_TO = {
  AccommodationUnit: 1,
  PhysicalRoom: 2,
  Both: 3,
};

export const AMENITY_APPLIES_TO_LABEL = {
  1: "Accommodation unit",
  2: "Room",
  3: "Both",
};

export const STAY_PACKAGE_CHARGING = {
  FixedTimeSlot: 1,
  Hourly: 2,
  Nightly: 3,
};

export const STAY_PACKAGE_CHARGING_LABEL = {
  1: "Fixed time slot",
  2: "Hourly",
  3: "Nightly",
};

export function stayPackagePriceLabel(pkg) {
  const scope = Number(pkg?.inventoryScope ?? pkg?.InventoryScope);
  const charging = Number(pkg?.chargingType ?? pkg?.ChargingType);
  const unit = scope === STAY_PACKAGE_SCOPE.WholeProperty
    ? "for the whole property"
    : scope === STAY_PACKAGE_SCOPE.WholeUnit
      ? "for the entire unit"
      : "per room";
  if (charging === STAY_PACKAGE_CHARGING.Hourly) return `${unit} / hour`;
  if (charging === STAY_PACKAGE_CHARGING.Nightly) return `${unit} / night`;
  return `${unit} / package`;
}