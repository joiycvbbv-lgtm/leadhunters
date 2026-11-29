import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/lib/auth/server";

/** Mantém as rotas Better Auth no mesmo domínio da aplicação. */
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => auth.handler(request),
      POST: ({ request }) => auth.handler(request),
    },
  },
});
