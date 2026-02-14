import { describe, it, expect, vi, beforeEach } from "vitest";
import { ColumnService } from "./column.service";
import { ColumnRepository } from "./column.repository";
import { TableRepository } from "@/modules/tables/table.repository";
import type { DataTypeEnum } from "@/generated/prisma/enums";

describe("ColumnService", () => {
  let mockColumnRepo: {
    findById: ReturnType<typeof vi.fn>;
    findByTableId: ReturnType<typeof vi.fn>;
    findByTableIdAndKey: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    deleteById: ReturnType<typeof vi.fn>;
  };
  let mockTableRepo: {
    findById: ReturnType<typeof vi.fn>;
  };

  const tableId = "table-1";
  const baseColumn = {
    id: "col-1",
    tableId,
    name: "Title",
    key: "title",
    dataType: "string" as DataTypeEnum,
    position: 0,
    width: 150,
    isRequired: false,
    isUnique: false,
    isHidden: false,
    defaultValue: null,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockColumnRepo = {
      findById: vi.fn(),
      findByTableId: vi.fn(),
      findByTableIdAndKey: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      deleteById: vi.fn(),
    };
    mockTableRepo = {
      findById: vi.fn(),
    };
  });

  describe("create", () => {
    it("creates column and returns result when table exists and key is unique", async () => {
      mockTableRepo.findById.mockResolvedValue({ id: tableId, name: "T1" });
      mockColumnRepo.findByTableIdAndKey.mockResolvedValue(null);
      mockColumnRepo.create.mockResolvedValue(baseColumn);

      const service = new ColumnService(
        mockColumnRepo as unknown as ColumnRepository,
        mockTableRepo as unknown as TableRepository,
      );
      const result = await service.create({
        tableId,
        name: "Title",
        key: "title",
        dataType: "string",
        position: 0,
      });

      expect(mockTableRepo.findById).toHaveBeenCalledWith(tableId);
      expect(mockColumnRepo.findByTableIdAndKey).toHaveBeenCalledWith(
        tableId,
        "title",
      );
      expect(mockColumnRepo.create).toHaveBeenCalledWith({
        tableId,
        name: "Title",
        key: "title",
        dataType: "string",
        position: 0,
      });
      expect(result.id).toBe("col-1");
      expect(result.tableId).toBe(tableId);
      expect(result.name).toBe("Title");
      expect(result.key).toBe("title");
      expect(result.dataType).toBe("string");
      expect(result.validationRules).toBe("Строка текста");
    });

    it("throws TABLE_NOT_FOUND when table does not exist", async () => {
      mockTableRepo.findById.mockResolvedValue(null);

      const service = new ColumnService(
        mockColumnRepo as unknown as ColumnRepository,
        mockTableRepo as unknown as TableRepository,
      );
      await expect(
        service.create({
          tableId: "missing",
          name: "Col",
          key: "col",
          dataType: "number",
          position: 0,
        }),
      ).rejects.toMatchObject({
        code: "TABLE_NOT_FOUND",
        message: "Table not found",
        statusCode: 404,
      });
      expect(mockColumnRepo.findByTableIdAndKey).not.toHaveBeenCalled();
      expect(mockColumnRepo.create).not.toHaveBeenCalled();
    });

    it("throws COLUMN_KEY_ALREADY_EXISTS when key already exists in table", async () => {
      mockTableRepo.findById.mockResolvedValue({ id: tableId });
      mockColumnRepo.findByTableIdAndKey.mockResolvedValue(baseColumn);

      const service = new ColumnService(
        mockColumnRepo as unknown as ColumnRepository,
        mockTableRepo as unknown as TableRepository,
      );
      await expect(
        service.create({
          tableId,
          name: "Another Title",
          key: "title",
          dataType: "string",
          position: 1,
        }),
      ).rejects.toMatchObject({
        code: "COLUMN_KEY_ALREADY_EXISTS",
        message: 'Column with key "title" already exists in this table',
        statusCode: 409,
      });
      expect(mockColumnRepo.create).not.toHaveBeenCalled();
    });
  });
});
