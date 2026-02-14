import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AuthRepository } from "./auth.repository";
import { AppError } from "@/modules/common/errors";

const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;

export class AuthService {
  constructor(private readonly repo: AuthRepository) {}

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new AppError({
        code: "JWT_SECRET_NOT_SET",
        message: "JWT secret is not configured",
        statusCode: 500,
      });
    }
    return secret;
  }

  async register(name: string, password: string) {
    const existing = await this.repo.findUserByName(name);
    if (existing) {
      throw new AppError({
        code: "USER_ALREADY_EXISTS",
        message: "User with this name already exists",
        statusCode: 409,
      });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await this.repo.createUser(name, hash);

    const token = this.generateAccessToken(user.id, user.name);

    return {
      user: { id: user.id, name: user.name },
      accessToken: token,
    };
  }

  async login(name: string, password: string) {
    const user = await this.repo.findUserByName(name);
    if (!user) {
      throw new AppError({
        code: "INVALID_CREDENTIALS",
        message: "Invalid credentials",
        statusCode: 401,
      });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      throw new AppError({
        code: "INVALID_CREDENTIALS",
        message: "Invalid credentials",
        statusCode: 401,
      });
    }

    const token = this.generateAccessToken(user.id, user.name);

    return {
      user: { id: user.id, name: user.name },
      accessToken: token,
    };
  }

  private generateAccessToken(userId: string, name: string) {
    const secret = this.getJwtSecret();
    return jwt.sign(
      {
        sub: userId,
        name,
      },
      secret,
      {
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      },
    );
  }
}
