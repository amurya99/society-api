
import { Hono } from "hono";
import type { AuthVariables } from "../middleware/auth.middleware";
import {
    registerPayment,
    verifyPayment,
    fetchPaymentsByFlat,
    fetchPaymentsBySociety,
    rejectPaymentRecord,
    voidPaymentRecord,
} from "../services/payment.service";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
};

type CreatePaymentBody = {
  flatId: string;
  receiptNumber: string;
  amountPaid: string;
  paymentDate: string;
  paymentMode: "UPI" | "BANK_TRANSFER" | "CASH" | "CHEQUE";
  transactionReference?: string | null;
  remarks?: string | null;
};

const paymentRoutes = new Hono<{
  Bindings: Bindings;
  Variables: AuthVariables;
}>();

paymentRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json<CreatePaymentBody>();

    const {
      flatId,
      receiptNumber,
      amountPaid,
      paymentDate,
      paymentMode,
      transactionReference,
      remarks,
    } = body;

    const payment = await registerPayment(
      c.env.HYPERDRIVE.connectionString,
      {
        societyId: c.get("auth").societyId,
        flatId,
        receiptNumber,
        amountPaid,
        paymentDate,
        paymentMode,
        transactionReference,
        remarks,
        recordedBy: c.get("auth").userId,
      }
    );

    if (!payment) {
      return c.json(
        { message: "Flat not found or inactive in this society" },
        404
      );
    }

    return c.json(
      {
        message: "Payment recorded successfully",
        data: payment,
      },
      201
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.startsWith("Invalid") ||
          error.message.includes("required") ||
          error.message.includes("exceed") ||
          error.message.includes("greater than zero")) {
        return c.json({ message: error.message }, 400);
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return c.json(
        { message: "Receipt number already exists" },
        409
      );
    }

    console.error("Payment creation failed:", error);

    return c.json(
      { message: "Unable to record payment" },
      500
    );
  }
});

paymentRoutes.patch("/:paymentId/verify", async (c) => {
  try {
    const paymentId = c.req.param("paymentId");
    const auth = c.get("auth");

    const payment = await verifyPayment(
      c.env.HYPERDRIVE.connectionString,
      paymentId,
      auth.societyId,
      auth.userId
    );

    if (!payment) {
      return c.json(
        {
          message:
            "Payment not found or is not pending verification",
        },
        404
      );
    }

    return c.json(
      {
        message: "Payment verified successfully",
        data: payment,
      },
      200
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("Invalid")
    ) {
      return c.json({ message: error.message }, 400);
    }

    console.error("Payment verification failed:", error);

    return c.json(
      { message: "Unable to verify payment" },
      500
    );
  }
});

paymentRoutes.get("/flat/:flatId", async (c) => {
  try {
    const flatId = c.req.param("flatId");
    const auth = c.get("auth");

    const payments = await fetchPaymentsByFlat(
      c.env.HYPERDRIVE.connectionString,
      auth.societyId,
      flatId
    );

    return c.json(
      {
        message: "Payment history retrieved successfully",
        data: payments,
      },
      200
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("Invalid")
    ) {
      return c.json({ message: error.message }, 400);
    }

    console.error("Payment history retrieval failed:", error);

    return c.json(
      { message: "Unable to retrieve payment history" },
      500
    );
  }
});

paymentRoutes.get("/", async (c) => {
  const auth = c.get("auth");

  const pageParam = c.req.query("page");
  const limitParam = c.req.query("limit");

  try {
    const result = await fetchPaymentsBySociety(
      c.env.HYPERDRIVE.connectionString,
      auth.societyId,
      {
        paymentStatus: c.req.query("paymentStatus"),
        paymentMode: c.req.query("paymentMode"),
        fromDate: c.req.query("fromDate"),
        toDate: c.req.query("toDate"),
        page: pageParam === undefined ? undefined : Number(pageParam),
        limit: limitParam === undefined ? undefined : Number(limitParam),
      }
    );

    const page = pageParam === undefined ? 1 : Number(pageParam);
    const limit = limitParam === undefined ? 20 : Number(limitParam);

    return c.json({
      message: "Payment history retrieved successfully",
      data: {
        payments: result.payments,
        pagination: {
          page,
          limit,
          totalCount: result.totalCount,
          totalPages: Math.ceil(result.totalCount / limit),
        },
      },
    }, 200);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Invalid")) {
      return c.json({ message: error.message }, 400);
    }

    console.error("Failed to retrieve payment history:", error);
    return c.json({ message: "Internal server error" }, 500);
  }
});

paymentRoutes.patch("/:paymentId/reject", async (c) => {
  const auth = c.get("auth");
  const paymentId = c.req.param("paymentId");

  try {
    const body = await c.req.json<{ rejectionReason: string }>();

    const payment = await rejectPaymentRecord(
      c.env.HYPERDRIVE.connectionString,
      paymentId,
      auth.societyId,
      auth.userId,
      body.rejectionReason
    );

    if (!payment) {
      return c.json({
        message: "Payment not found or cannot be rejected",
      }, 404);
    }

    return c.json({
      message: "Payment rejected successfully",
      data: payment,
    }, 200);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Invalid")) {
      return c.json({ message: error.message }, 400);
    }

    console.error("Failed to reject payment:", error);
    return c.json({ message: "Internal server error" }, 500);
  }
});

paymentRoutes.patch("/:paymentId/void", async (c) => {
  const auth = c.get("auth");
  const paymentId = c.req.param("paymentId");

  try {
    const body = await c.req.json<{ voidReason: string }>();

    const payment = await voidPaymentRecord(
      c.env.HYPERDRIVE.connectionString,
      paymentId,
      auth.societyId,
      auth.userId,
      body.voidReason
    );

    if (!payment) {
      return c.json({
        message: "Payment not found or cannot be voided",
      }, 404);
    }

    return c.json({
      message: "Payment voided successfully",
      data: payment,
    }, 200);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Invalid")) {
      return c.json({ message: error.message }, 400);
    }

    console.error("Failed to void payment:", error);
    return c.json({ message: "Internal server error" }, 500);
  }
});

export default paymentRoutes;
