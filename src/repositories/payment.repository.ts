
import { createDbClient } from "../db/client";

export type PaymentMode =
  | "UPI"
  | "BANK_TRANSFER"
  | "CASH"
  | "CHEQUE";

export type PaymentStatus =
  | "PENDING_VERIFICATION"
  | "CONFIRMED"
  | "REJECTED"
  | "VOIDED";

export type PaymentHistoryFilters = {
  paymentStatus?: PaymentStatus;
  paymentMode?: PaymentMode;
  fromDate?: string;
  toDate?: string;
  limit: number;
  offset: number;
};

export type PaginatedPayments = {
  payments: Payment[];
  totalCount: number;
};

export type Payment = {
  payment_id: string;
  society_id: string;
  flat_id: string;
  receipt_number: string;
  amount_paid: string;
  payment_date: string;
  payment_mode: PaymentMode;
  transaction_reference: string | null;
  payment_status: PaymentStatus;
  remarks: string | null;
  recorded_by: string;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  voided_by: string | null;
  voided_at: string | null;
};

export type CreatePaymentInput = {
  societyId: string;
  flatId: string;
  receiptNumber: string;
  amountPaid: string;
  paymentDate: string;
  paymentMode: PaymentMode;
  transactionReference?: string | null;
  remarks?: string | null;
  recordedBy: string;
};

export async function createPayment(
  connectionString: string,
  input: CreatePaymentInput
): Promise<Payment | null> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<Payment>(
      `INSERT INTO payments (
         society_id,
         flat_id,
         receipt_number,
         amount_paid,
         payment_date,
         payment_mode,
         transaction_reference,
         payment_status,
         remarks,
         recorded_by
       )
       SELECT
         f.society_id,
         f.flat_id,
         $3,
         $4,
         $5,
         $6,
         $7,
         'PENDING_VERIFICATION',
         $8,
         $9
       FROM flats f
       WHERE f.flat_id = $1
         AND f.society_id = $2
         AND f.is_active = TRUE
       RETURNING
         payment_id,
         society_id,
         flat_id,
         receipt_number,
         amount_paid,
         payment_date,
         payment_mode,
         transaction_reference,
         payment_status,
         remarks,
         recorded_by,
         verified_by,
         verified_at,
         created_at`,
      [
        input.flatId,
        input.societyId,
        input.receiptNumber,
        input.amountPaid,
        input.paymentDate,
        input.paymentMode,
        input.transactionReference ?? null,
        input.remarks ?? null,
        input.recordedBy,
      ]
    );

    return result.rows[0] ?? null;
  } finally {
    await client.end();
  }
}

export async function confirmPayment(
  connectionString: string,
  paymentId: string,
  societyId: string,
  verifiedBy: string
): Promise<Payment | null> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<Payment>(
      `UPDATE payments
       SET
         payment_status = 'CONFIRMED',
         verified_by = $3,
         verified_at = CURRENT_TIMESTAMP
       WHERE payment_id = $1
         AND society_id = $2
         AND payment_status = 'PENDING_VERIFICATION'
       RETURNING
         payment_id,
         society_id,
         flat_id,
         receipt_number,
         amount_paid,
         payment_date,
         payment_mode,
         transaction_reference,
         payment_status,
         remarks,
         recorded_by,
         verified_by,
         verified_at,
         created_at`,
      [paymentId, societyId, verifiedBy]
    );

    return result.rows[0] ?? null;
  } finally {
    await client.end();
  }
}

export async function getPaymentsByFlat(
  connectionString: string,
  societyId: string,
  flatId: string
): Promise<Payment[]> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<Payment>(
      `SELECT
         payment_id,
         society_id,
         flat_id,
         receipt_number,
         amount_paid,
         payment_date,
         payment_mode,
         transaction_reference,
         payment_status,
         remarks,
         recorded_by,
         verified_by,
         verified_at,
         created_at
       FROM payments
       WHERE society_id = $1
         AND flat_id = $2
       ORDER BY payment_date DESC, created_at DESC`,
      [societyId, flatId]
    );

    return result.rows;
  } finally {
    await client.end();
  }
}

export async function getPaymentsBySociety(
  connectionString: string,
  societyId: string,
  filters: PaymentHistoryFilters
): Promise<PaginatedPayments> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const queryParams = [
      societyId,
      filters.paymentStatus ?? null,
      filters.paymentMode ?? null,
      filters.fromDate ?? null,
      filters.toDate ?? null,
    ];

    const whereClause = `
      WHERE society_id = $1
        AND ($2::varchar IS NULL OR payment_status = $2)
        AND ($3::varchar IS NULL OR payment_mode = $3)
        AND ($4::timestamptz IS NULL OR payment_date >= $4)
        AND ($5::timestamptz IS NULL OR payment_date < $5)
    `;

    const countResult = await client.query<{ total_count: string }>(
      `SELECT COUNT(*) AS total_count
       FROM payments
       ${whereClause}`,
      queryParams
    );

    const paymentResult = await client.query<Payment>(
      `SELECT
         payment_id,
         society_id,
         flat_id,
         receipt_number,
         amount_paid,
         payment_date,
         payment_mode,
         transaction_reference,
         payment_status,
         remarks,
         recorded_by,
         verified_by,
         verified_at,
         created_at
       FROM payments
       ${whereClause}
       ORDER BY payment_date DESC, created_at DESC
       LIMIT $6 OFFSET $7`,
      [...queryParams, filters.limit, filters.offset]
    );

    return {
      payments: paymentResult.rows,
      totalCount: Number(countResult.rows[0].total_count),
    };
  } finally {
    await client.end();
  }
}

export async function rejectPayment(
  connectionString: string,
  paymentId: string,
  societyId: string,
  verifiedBy: string,
  rejectionReason: string
): Promise<Payment | null> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<Payment>(
      `UPDATE payments
       SET payment_status = 'REJECTED',
           verified_by = $3,
           verified_at = CURRENT_TIMESTAMP,
           remarks = CASE
             WHEN remarks IS NULL OR remarks = ''
             THEN $4
             ELSE remarks || E'\\nRejection reason: ' || $4
           END
       WHERE payment_id = $1
         AND society_id = $2
         AND payment_status = 'PENDING_VERIFICATION'
       RETURNING *`,
      [paymentId, societyId, verifiedBy, rejectionReason]
    );

    return result.rows[0] ?? null;
  } finally {
    await client.end();
  }
}

export async function voidPayment(
  connectionString: string,
  paymentId: string,
  societyId: string,
  voidedBy: string,
  voidReason: string
): Promise<Payment | null> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<Payment>(
      `UPDATE payments
       SET payment_status = 'VOIDED',
           voided_by = $3,
           voided_at = CURRENT_TIMESTAMP,
           remarks = CASE
             WHEN remarks IS NULL OR remarks = ''
             THEN 'Void reason: ' || $4
             ELSE remarks || E'\\nVoid reason: ' || $4
           END
       WHERE payment_id = $1
         AND society_id = $2
         AND payment_status IN ('PENDING_VERIFICATION', 'CONFIRMED')
       RETURNING *`,
      [paymentId, societyId, voidedBy, voidReason]
    );

    return result.rows[0] ?? null;
  } finally {
    await client.end();
  }
}
