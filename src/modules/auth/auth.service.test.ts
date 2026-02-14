import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthService } from "./auth.service";
import { AuthRepository } from "./auth.repository";
import { AppError } from "@/modules/common/errors";

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn((password: string) => Promise.resolve(`hashed:${password}`)),
    compare: vi.fn((password: string, hash: string) =>
      Promise.resolve(hash === `hashed:${password}`),
    ),
  },
}));

vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn(() => "mock-jwt-token"),
  },
}));

const originalEnv = process.env;

describe("AuthService", () => {
  let mockRepo: {
    findUserByName: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv, JWT_SECRET: "test-secret" };
    mockRepo = {
      findUserByName: vi.fn(),
      createUser: vi.fn(),
    };
  });

  describe("register", () => {
    it("creates user and returns user + accessToken", async () => {
      mockRepo.findUserByName.mockResolvedValue(null);
      mockRepo.createUser.mockResolvedValue({
        id: "user-1",
        name: "alice",
        password: "hashed:secret",
      });

      const service = new AuthService(mockRepo as unknown as AuthRepository);
      const result = await service.register("alice", "secret");

      expect(mockRepo.findUserByName).toHaveBeenCalledWith("alice");
      expect(mockRepo.createUser).toHaveBeenCalledWith("alice", "hashed:secret");
      expect(result.user).toEqual({ id: "user-1", name: "alice" });
      expect(result.accessToken).toBe("mock-jwt-token");
    });

    it("throws USER_ALREADY_EXISTS when name is taken", async () => {
      mockRepo.findUserByName.mockResolvedValue({
        id: "existing",
        name: "alice",
        password: "hash",
      });

      const service = new AuthService(mockRepo as unknown as AuthRepository);
      await expect(service.register("alice", "secret")).rejects.toMatchObject({
        code: "USER_ALREADY_EXISTS",
        statusCode: 409,
      });
      expect(mockRepo.createUser).not.toHaveBeenCalled();
    });
  });

  describe("login", () => {
    it("returns user and token for valid credentials", async () => {
      mockRepo.findUserByName.mockResolvedValue({
        id: "user-1",
        name: "alice",
        password: "hashed:secret",
      });

      const service = new AuthService(mockRepo as unknown as AuthRepository);
      const result = await service.login("alice", "secret");

      expect(result.user).toEqual({ id: "user-1", name: "alice" });
      expect(result.accessToken).toBe("mock-jwt-token");
    });

    it("throws INVALID_CREDENTIALS when user not found", async () => {
      mockRepo.findUserByName.mockResolvedValue(null);

      const service = new AuthService(mockRepo as unknown as AuthRepository);
      await expect(service.login("unknown", "secret")).rejects.toMatchObject({
        code: "INVALID_CREDENTIALS",
        statusCode: 401,
      });
    });

    it("throws INVALID_CREDENTIALS when password wrong", async () => {
      mockRepo.findUserByName.mockResolvedValue({
        id: "user-1",
        name: "alice",
        password: "hashed:other",
      });

      const service = new AuthService(mockRepo as unknown as AuthRepository);
      await expect(service.login("alice", "wrong")).rejects.toMatchObject({
        code: "INVALID_CREDENTIALS",
        statusCode: 401,
      });
    });
  });

  describe("JWT secret", () => {
    it("throws when JWT_SECRET is not set", async () => {
      process.env.JWT_SECRET = "";
      mockRepo.findUserByName.mockResolvedValue(null);
      mockRepo.createUser.mockResolvedValue({
        id: "u",
        name: "a",
        password: "h",
      });

      const service = new AuthService(mockRepo as unknown as AuthRepository);
      await expect(service.register("a", "p")).rejects.toMatchObject({
        code: "JWT_SECRET_NOT_SET",
        statusCode: 500,
      });
    });
  });
});
