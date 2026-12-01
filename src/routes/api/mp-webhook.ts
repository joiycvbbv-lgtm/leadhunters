import { createFileRoute } from "@tanstack/react-router";
import { readLimitedBody } from "@/lib/read-limited-body.server";

const MAX_WEBHOOK_BYTES = 16 * 1024;
const PAYMENT_ID = /^(?:\d{1,32}|[A-Za-z][A-Za-z0-9_-]{2,199})$/;

/** Aviso do Mercado Pago quando um Pix é pago. Só serve para liberar a key mais rápido. */
async function handle({ request }: { request: Request }) {
  const url = new URL(request.url);
  let paymentId = url.searchParams.get("data.id") || url.searchParams.get("id") || "";

  if (!paymentId && request.method === "POST") {
    const body = await readLimitedBody(request, MAX_WEBHOOK_BYTES);
    if (!body.ok) return new Response("Invalid webhook body", { status: body.status });
    try {
      const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body.bytes)) as {
        data?: { id?: string | number };
      } | null;
      paymentId = parsed?.data?.id ? String(parsed.data.id) : "";
    } catch {
      return new Response("Invalid webhook payload", { status: 400 });
    }
  }

  if (paymentId && !PAYMENT_ID.test(paymentId)) {
    return new Response("Invalid payment id", { status: 400 });
  }

  if (paymentId) {
    try {
      const { getDb: getSql } = await import("@/lib/db-app.server");
      const { fulfillOrder } = await import("@/lib/shop.server");
      const sql = await getSql();
      const rows = await sql.query<{ id: string }>("select id from orders where mp_payment_id = $1", [paymentId]);
      // fulfillOrder confere o pagamento direto no Mercado Pago; o aviso em si não é confiado.
      if (rows[0]) await fulfillOrder(rows[0].id);
    } catch (error) {
      console.error("[mp-webhook]", error);
      return new Response("Webhook processing failed", { status: 500 });
    }
  }
  return new Response("ok", { status: 200 });
}

export const Route = createFileRoute("/api/mp-webhook")({
  server: { handlers: { GET: handle, POST: handle } },
});
