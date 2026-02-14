import { NextRequest } from "next/server";
import { verifyAccessToken } from "./verify-token";

export type AuthContext = {
  userId: string;
  userName: string;
};

export type RouteContext = {
  params?: Promise<Record<string, string>>;
  auth: AuthContext;
};
type Handler = (req: NextRequest, context?: RouteContext) => Promise<Response>;

type NextJsRouteContext = { params?: Promise<Record<string, string>> };
type NextJsHandler = (
  req: NextRequest,
  context?: NextJsRouteContext,
) => Promise<Response>;

export function withAuth(handler: Handler): NextJsHandler {
  return async (req, context) => {
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return new Response(
        JSON.stringify({
          error: {
            code: "UNAUTHORIZED",
            message: "Missing or invalid Authorization header",
          },
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    let payload: { sub: string; name: string };
    try {
      payload = verifyAccessToken(token);
    } catch {
      return new Response(
        JSON.stringify({
          error: { code: "UNAUTHORIZED", message: "Invalid or expired token" },
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const auth: AuthContext = {
      userId: payload.sub,
      userName: payload.name,
    };

    return handler(req, { ...context, auth } as RouteContext & {
      auth: AuthContext;
    });
  };
}
