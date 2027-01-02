import jwt from "jsonwebtoken";

const getSecret = (key: string): string => {
  const secret = process.env[key];

  if (!secret) {
    throw new Error(`${key} is missing from environment variables.`);
  }

  return secret;
};

export const generateAccessToken = (userId: string): string => {
  return jwt.sign(
    { userId, type: "access" },
    getSecret("JWT_ACCESS_SECRET"),
    { expiresIn: "15m" }
  );
};

export const generateRefreshToken = (
  userId: string,
  rememberMe = true
): string => {
  return jwt.sign(
    { userId, type: "refresh", rememberMe },
    getSecret("JWT_REFRESH_SECRET"),
    { expiresIn: "7d" }
  );
};

export const verifyAccessToken = (token: string): jwt.JwtPayload => {
  const payload = jwt.verify(token, getSecret("JWT_ACCESS_SECRET"));

  if (typeof payload === "string" || payload.type !== "access") {
    throw new Error("Invalid access token.");
  }

  return payload;
};

export const verifyRefreshToken = (token: string): jwt.JwtPayload => {
  const payload = jwt.verify(token, getSecret("JWT_REFRESH_SECRET"));

  if (typeof payload === "string" || payload.type !== "refresh") {
    throw new Error("Invalid refresh token.");
  }

  return payload;
};
