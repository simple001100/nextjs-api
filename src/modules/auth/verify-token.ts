import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

export type AccessTokenPayload = {
  sub: string;
  name: string;
};

export function verifyAccessToken(token: string): AccessTokenPayload {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  const payload = jwt.verify(token, JWT_SECRET) as AccessTokenPayload;
  if (!payload.sub || !payload.name) {
    throw new Error("Invalid token payload");
  }
  return payload;
}
