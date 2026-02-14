import { describe, it, expect, vi, beforeEach } from "vitest";
import { TableService } from "./table.service";
import { TableRepository } from "./table.repository";

describe("TableService", () => {
  let mockRepo: {
    findByName: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    deleteById: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockRepo = {
      findByName: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      deleteById: vi.fn(),
    };
  });

  describe("create", () => {
    it("creates table and returns result when name is unique", async () => {
      mockRepo.findByName.mockResolvedValue(null);
      const created = {
        id: "table-1",
        name: "My Table",
        description: "Description",
        createdAt: new Date("2025-01-01"),
        updatedAt: new Date("2025-01-01"),
        createdBy: "user-1",
      };
      mockRepo.create.mockResolvedValue(created);

      const service = new TableService(mockRepo as unknown as TableRepository);
      const result = await service.create({
        name: "My Table",
        description: "Description",
        createdBy: "user-1",
      });

      expect(mockRepo.findByName).toHaveBeenCalledWith("My Table");
      expect(mockRepo.create).toHaveBeenCalledWith({
        name: "My Table",
        description: "Description",
        createdBy: "user-1",
      });
      expect(result).toEqual({
        id: "table-1",
        name: "My Table",
        description: "Description",
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
        createdBy: "user-1",
      });
    });

    it("creates table with only name when description and createdBy not provided", async () => {
      mockRepo.findByName.mockResolvedValue(null);
      mockRepo.create.mockResolvedValue({
        id: "t2",
        name: "Minimal",
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: null,
      });

      const service = new TableService(mockRepo as unknown as TableRepository);
      await service.create({ name: "Minimal" });

      expect(mockRepo.create).toHaveBeenCalledWith({ name: "Minimal" });
    });

    it("throws TABLE_ALREADY_EXISTS when table with same name exists", async () => {
      mockRepo.findByName.mockResolvedValue({
        id: "existing",
        name: "Taken",
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: null,
      });

      const service = new TableService(mockRepo as unknown as TableRepository);
      await expect(
        service.create({ name: "Taken", description: null, createdBy: null }),
      ).rejects.toMatchObject({
        code: "TABLE_ALREADY_EXISTS",
        message: "Table with this name already exists",
        statusCode: 409,
      });
      expect(mockRepo.create).not.toHaveBeenCalled();
    });
  });
});
