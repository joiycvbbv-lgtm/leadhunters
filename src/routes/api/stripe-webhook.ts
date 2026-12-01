import { createHmac, timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { readLimitedBody } from "@/lib/read-limited-body.server";

const MAX_WEBHOOK_BYTES = 1024 * 1024;

function validStripeSignature(payload: Uint8Array, header: string, secret: string) {
  if (!header || header.length > 4096) return false;
  const parts = header.split(",").map((part) => part.split("=", 2));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts
    .filter(([key]) => key === "v1")
    .map(([, value]) => value)
    .filter((value): value is string => typeof value === "string" && /^[a-f0-9]{64}$/i.test(value));
  if (!timestamp || !/^\d{1,12}$/.test(timestamp) || !signatures.length) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) return false;
  const expected = createHmac("sha256", secret)
    .update(timestamp + ".")
    .update(payload)
    .digest();
  return signatures.some((signature) => timingSafeEqual(expected, Buffer.from(signature, "hex")));
}

async function handle({ request }: { request: Request }) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) return new Response("Webhook not configured", { status: 503 });
  const signature = request.headers.get("stripe-signature") || "";
  if (!signature || signature.length > 4096) return new Response("Invalid signature", { status: 400 });

  const body = await readLimitedBody(request, MAX_WEBHOOK_BYTES);
  if (!body.ok) return new Response("Webhook body too large or invalid", { status: body.status });
  if (!validStripeSignature(body.bytes, signature, secret)) {
    return new Response("Invalid signature", { status: 400 });
  }

  let event: {
    type?: string;
    data?: { object?: {
      id?: string;
      client_reference_id?: string;
      metadata?: { order_id?: string };
      amount_total?: number;
      currency?: string;
      payment_status?: string;
    } };
  };
  try {
    event = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body.bytes));
  } catch {
    return new Response("Invalid webhook payload", { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const session = event.data?.object;
      const orderId = session?.metadata?.order_id || session?.client_reference_id || "";
      if (orderId && session?.id) {
        const { fulfillStripeOrder } = await import("@/lib/shop.server");
        const confirmed = await fulfillStripeOrder({
          orderId,
          sessionId: session.id,
          amountTotal: Number(session.amount_total),
          currency: String(session.currency || ""),
          paymentStatus: String(session.payment_status || ""),
        });
        if (!confirmed) return new Response("Order not confirmed", { status: 400 });
      }
    }
    return new Response("ok", { status: 200 });
  } catch (error) {
    console.error("[stripe-webhook]", error);
    return new Response("Webhook processing failed", { status: 500 });
  }
}

export const Route = createFileRoute("/api/stripe-webhook")({
  server: { handlers: { POST: handle } },
});
