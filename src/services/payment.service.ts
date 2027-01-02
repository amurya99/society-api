
import {
  createPayment,
  confirmPayment,
  getPaymentsByFlat,
  getPaymentsBySociety,
  type CreatePaymentInput,
  type Payment,
  type PaymentMode,
  type PaymentHistoryFilters,
  type PaginatedPayments,
  rejectPayment,
  voidPayment,
} from "../repositories/payment.repository";

const PAYMENT_MODES: PaymentMode[] = [
  "UPI",
  "BANK_TRANSFER",
  "CASH",
  "CHEQUE",
];

export async function registerPayment(
  connectionString: string,
  input: CreatePaymentInput
): Promise<Payment | null> {
  const societyId = input.societyId.trim();
  const flatId = input.flatId.trim();
  const receiptNumber = input.receiptNumber.trim();
  const amountPaid = input.amountPaid.trim();
  const paymentDate = input.paymentDate.trim();
  const paymentMode = input.paymentMode;
  const transactionReference = input.transactionReference?.trim() || null;
  const remarks = input.remarks?.trim() || null;
  const recordedBy = input.recordedBy.trim();

  if (!/^\d+$/.test(societyId)) {
    throw new Error("Invalid society ID");
  }

  if (!/^\d+$/.test(flatId)) {
    throw new Error("Invalid flat ID");
  }

  if (!/^\d+$/.test(recordedBy)) {
    throw new Error("Invalid user ID");
  }

  if (!receiptNumber) {
    throw new Error("Receipt number is required");
  }

  if (receiptNumber.length > 100) {
    throw new Error("Receipt number cannot exceed 100 characters");
  }

  // Accept positive decimal amounts with up to two decimal places.
  // Keep the amount as a string to avoid floating-point precision issues.
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(amountPaid)) {
    throw new Error("Invalid payment amount");
  }

  if (Number(amountPaid) <= 0) {
    throw new Error("Payment amount must be greater than zero");
  }

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      paymentDate
    ) ||
    !Number.isFinite(Date.parse(paymentDate))
  ) {
    throw new Error("Invalid payment date");
  }

  if (!PAYMENT_MODES.includes(paymentMode)) {
    throw new Error("Invalid payment mode");
  }

  if (transactionReference && transactionReference.length > 100) {
    throw new Error("Transaction reference cannot exceed 100 characters");
  }

  if (remarks && remarks.length > 2000) {
    throw new Error("Remarks cannot exceed 2000 characters");
  }

  return createPayment(connectionString, {
    ...input,
    societyId,
    flatId,
    receiptNumber,
    amountPaid,
    paymentDate,
    paymentMode,
    transactionReference,
    remarks,
    recordedBy,
  });
}

export async function verifyPayment(
  connectionString: string,
  paymentId: string,
  societyId: string,
  verifiedBy: string
): Promise<Payment | null> {
  if (!/^\d+$/.test(paymentId)) {
    throw new Error("Invalid payment ID");
  }

  if (!/^\d+$/.test(societyId)) {
    throw new Error("Invalid society ID");
  }

  if (!/^\d+$/.test(verifiedBy)) {
    throw new Error("Invalid user ID");
  }

  return confirmPayment(
    connectionString,
    paymentId,
    societyId,
    verifiedBy
  );
}

export async function fetchPaymentsByFlat(
  connectionString: string,
  societyId: string,
  flatId: string
): Promise<Payment[]> {
  if (!/^\d+$/.test(societyId)) {
    throw new Error("Invalid society ID");
  }

  if (!/^\d+$/.test(flatId)) {
    throw new Error("Invalid flat ID");
  }

  return getPaymentsByFlat(
    connectionString,
    societyId,
    flatId
  );
}

export async function fetchPaymentsBySociety(
  connectionString: string,
  societyId: string,
  filters: {
    paymentStatus?: string;
    paymentMode?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }
): Promise<PaginatedPayments> {
  if (!/^\d+$/.test(societyId)) {
    throw new Error("Invalid society ID");
  }

  const validStatuses = [
    "PENDING_VERIFICATION",
    "CONFIRMED",
    "REJECTED",
    "VOIDED",
  ];

  const validModes = [
    "UPI",
    "BANK_TRANSFER",
    "CASH",
    "CHEQUE",
  ];

  if (
    filters.paymentStatus &&
    !validStatuses.includes(filters.paymentStatus)
  ) {
    throw new Error("Invalid payment status");
  }

  if (
    filters.paymentMode &&
    !validModes.includes(filters.paymentMode)
  ) {
    throw new Error("Invalid payment mode");
  }

  const isValidDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

  if (filters.fromDate && !isValidDate(filters.fromDate)) {
    throw new Error("Invalid from date");
  }

  if (filters.toDate && !isValidDate(filters.toDate)) {
    throw new Error("Invalid to date");
  }

  if (
    filters.fromDate &&
    filters.toDate &&
    filters.fromDate > filters.toDate
  ) {
    throw new Error("From date cannot be after to date");
  }

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Invalid page number");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be between 1 and 100");
  }

  // Convert the inclusive end date to an exclusive next-day boundary.
  const exclusiveToDate = filters.toDate
    ? new Date(
        new Date(`${filters.toDate}T00:00:00Z`).getTime() +
          24 * 60 * 60 * 1000
      ).toISOString()
    : undefined;

  const repositoryFilters: PaymentHistoryFilters = {
    paymentStatus: filters.paymentStatus as
      | "PENDING_VERIFICATION"
      | "CONFIRMED"
      | "REJECTED"
      | "VOIDED"
      | undefined,
    paymentMode: filters.paymentMode as
      | "UPI"
      | "BANK_TRANSFER"
      | "CASH"
      | "CHEQUE"
      | undefined,
    fromDate: filters.fromDate
      ? `${filters.fromDate}T00:00:00.000Z`
      : undefined,
    toDate: exclusiveToDate,
    limit,
    offset: (page - 1) * limit,
  };

  return getPaymentsBySociety(
    connectionString,
    societyId,
    repositoryFilters
  );
}

export async function rejectPaymentRecord(
  connectionString: string,
  paymentId: string,
  societyId: string,
  verifiedBy: string,
  rejectionReason: string
): Promise<Payment | null> {
  if (!/^\d+$/.test(paymentId)) {
    throw new Error("Invalid payment ID");
  }

  if (!/^\d+$/.test(societyId)) {
    throw new Error("Invalid society ID");
  }

  if (!/^\d+$/.test(verifiedBy)) {
    throw new Error("Invalid verifier ID");
  }

  const reason = rejectionReason.trim();

  if (!reason || reason.length > 1000) {
    throw new Error("Invalid rejection reason");
  }

  return rejectPayment(
    connectionString,
    paymentId,
    societyId,
    verifiedBy,
    reason
  );
}

export async function voidPaymentRecord(
  connectionString: string,
  paymentId: string,
  societyId: string,
  voidedBy: string,
  voidReason: string
): Promise<Payment | null> {
  if (!/^\d+$/.test(paymentId)) {
    throw new Error("Invalid payment ID");
  }

  if (!/^\d+$/.test(societyId)) {
    throw new Error("Invalid society ID");
  }

  if (!/^\d+$/.test(voidedBy)) {
    throw new Error("Invalid user ID");
  }

  const reason = voidReason.trim();

  if (!reason || reason.length > 1000) {
    throw new Error("Invalid void reason");
  }

  return voidPayment(
    connectionString,
    paymentId,
    societyId,
    voidedBy,
    reason
  );
}