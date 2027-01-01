
import { SignJWT, jwtVerify } from "jose";

const JWT_ISSUER = "society-api";
const JWT_AUDIENCE = "society-app";
const JWT_EXPIRATION = "1h";

export type AuthTokenPayload = {
  userId: string;
  societyId: string;
  role: "ADMIN" | "TREASURER" | "RESIDENT";
};

function getSecret(secret: string): Uint8Array {
  if (!secret || secret.length < 32) {
    throw new Error("JWT secret must be at least 32 characters long");
  }

  return new TextEncoder().encode(secret);
}

export async function createAuthToken(
  payload: AuthTokenPayload,
  secret: string
): Promise<string> {
  return new SignJWT({
    societyId: payload.societyId,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRATION)
    .sign(getSecret(secret));
}

export async function verifyAuthToken(
  token: string,
  secret: string
): Promise<AuthTokenPayload> {
  const { payload } = await jwtVerify(token, getSecret(secret), {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    algorithms: ["HS256"],
  });

  if (
    typeof payload.sub !== "string" ||
    typeof payload.societyId !== "string" ||
    !["ADMIN", "TREASURER", "RESIDENT"].includes(
      payload.role as string
    )
  ) {
    throw new Error("Invalid authentication token payload");
  }

  return {
    userId: payload.sub,
    societyId: payload.societyId,
    role: payload.role as AuthTokenPayload["role"],
  };
}
