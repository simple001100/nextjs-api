import { describe, it, expect, vi, beforeEach } from "vitest";
import { RowService } from "./row.service";
import { RowRepository } from "./row.repository";
import { TableRepository } from "@/modules/tables/table.repository";
import { ColumnRepository } from "@/modules/columns/column.repository";
import type { DataTypeEnum } from "@/generated/prisma/enums";

describe("RowService", () => {
  const tableId = "table-1";
  const rowId = "row-1";

  let mockRowRepo: {
    findById: ReturnType<typeof vi.fn>;
    findByIdForTable: ReturnType<typeof vi.fn>;
    findByTableId: ReturnType<typeof vi.fn>;
    getMaxPosition: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    createCells: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    upsertCell: ReturnType<typeof vi.fn>;
    deleteById: ReturnType<typeof vi.fn>;
  };
  let mockTableRepo: { findById: ReturnType<typeof vi.fn> };
  let mockColumnRepo: { findByTableId: ReturnType<typeof vi.fn> };

  const columns = [
    {
      id: "col-1",
      tableId,
      key: "title",
      name: "Title",
      dataType: "string" as DataTypeEnum,
      isRequired: true,
      defaultValue: null,
    },
    {
      id: "col-2",
      tableId,
      key: "count",
      name: "Count",
      dataType: "number" as DataTypeEnum,
      isRequired: false,
      defaultValue: 0,
    },
  ];

  function makeRowWithCells(cells: Array<{ key: string; value: unknown }>) {
    return {
      id: rowId,
      tableId,
      position: 0,
      createdAt: new Date("2025-01-01"),
      updatedAt: new Date("2025-01-01"),
      createdBy: "user-1",
      cells: cells.map((c, i) => {
        const col = columns.find((x) => x.key === c.key)!;
        return {
          id: `cell-${i}`,
          columnId: col.id,
          value: c.value,
          version: 1,
          column: {
            id: col.id,
            key: col.key,
            name: col.name,
            dataType: col.dataType,
          },
        };
      }),
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockRowRepo = {
      findById: vi.fn(),
      findByIdForTable: vi.fn(),
      findByTableId: vi.fn(),
      getMaxPosition: vi.fn(),
      create: vi.fn(),
      createCells: vi.fn(),
      update: vi.fn(),
      upsertCell: vi.fn(),
      deleteById: vi.fn(),
    };
    mockTableRepo = { findById: vi.fn() };
    mockColumnRepo = { findByTableId: vi.fn() };
  });

  describe("create", () => {
    it("creates row with cells and returns result", async () => {
      mockTableRepo.findById.mockResolvedValue({ id: tableId });
      mockColumnRepo.findByTableId.mockResolvedValue(columns);
      mockRowRepo.getMaxPosition.mockResolvedValue(-1);
      mockRowRepo.create.mockResolvedValue({
        id: rowId,
        tableId,
        position: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: "user-1",
        cells: [],
      });
      mockRowRepo.createCells.mockResolvedValue([]);
      mockRowRepo.findById.mockResolvedValue(
        makeRowWithCells([
          { key: "title", value: "Hello" },
          { key: "count", value: 42 },
        ]),
      );

      const service = new RowService(
        mockRowRepo as unknown as RowRepository,
        mockTableRepo as unknown as TableRepository,
        mockColumnRepo as unknown as ColumnRepository,
      );
      const result = await service.create(
        tableId,
        {
          cells: { title: "Hello", count: 42 },
        },
        "user-1",
      );

      expect(mockTableRepo.findById).toHaveBeenCalledWith(tableId);
      expect(mockColumnRepo.findByTableId).toHaveBeenCalledWith(tableId);
      expect(mockRowRepo.getMaxPosition).toHaveBeenCalledWith(tableId);
      expect(mockRowRepo.create).toHaveBeenCalledWith({
        tableId,
        position: 0,
        createdBy: "user-1",
      });
      expect(mockRowRepo.createCells).toHaveBeenCalled();
      expect(mockRowRepo.findById).toHaveBeenCalledWith(rowId);

      expect(result.id).toBe(rowId);
      expect(result.tableId).toBe(tableId);
      expect(result.position).toBe(0);
      expect(result.cells.title).toEqual({ value: "Hello", version: 1 });
      expect(result.cells.count).toEqual({ value: 42, version: 1 });
      expect(result.createdBy).toBe("user-1");
    });

    it("uses default position when not provided (getMaxPosition + 1)", async () => {
      mockTableRepo.findById.mockResolvedValue({ id: tableId });
      mockColumnRepo.findByTableId.mockResolvedValue(columns);
      mockRowRepo.getMaxPosition.mockResolvedValue(5);
      mockRowRepo.create.mockResolvedValue({
        id: rowId,
        tableId,
        position: 6,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: null,
        cells: [],
      });
      mockRowRepo.createCells.mockResolvedValue([]);
      mockRowRepo.findById.mockResolvedValue(
        makeRowWithCells([{ key: "title", value: "A" }, { key: "count", value: 0 }]),
      );

      const service = new RowService(
        mockRowRepo as unknown as RowRepository,
        mockTableRepo as unknown as TableRepository,
        mockColumnRepo as unknown as ColumnRepository,
      );
      await service.create(tableId, { cells: { title: "A" } });

      expect(mockRowRepo.create).toHaveBeenCalledWith({
        tableId,
        position: 6,
        createdBy: null,
      });
    });

    it("uses column default value when cell not provided", async () => {
      mockTableRepo.findById.mockResolvedValue({ id: tableId });
      mockColumnRepo.findByTableId.mockResolvedValue(columns);
      mockRowRepo.getMaxPosition.mockResolvedValue(-1);
      mockRowRepo.create.mockResolvedValue({
        id: rowId,
        tableId,
        position: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: null,
        cells: [],
      });
      mockRowRepo.createCells.mockResolvedValue([]);
      mockRowRepo.findById.mockResolvedValue(
        makeRowWithCells([{ key: "title", value: "Only title" }, { key: "count", value: 0 }]),
      );

      const service = new RowService(
        mockRowRepo as unknown as RowRepository,
        mockTableRepo as unknown as TableRepository,
        mockColumnRepo as unknown as ColumnRepository,
      );
      const result = await service.create(tableId, {
        cells: { title: "Only title" },
      });

      expect(result.cells.title.value).toBe("Only title");
      expect(result.cells.count.value).toBe(0);
    });

    it("throws TABLE_NOT_FOUND when table does not exist", async () => {
      mockTableRepo.findById.mockResolvedValue(null);

      const service = new RowService(
        mockRowRepo as unknown as RowRepository,
        mockTableRepo as unknown as TableRepository,
        mockColumnRepo as unknown as ColumnRepository,
      );
      await expect(
        service.create("missing-table", { cells: {} }),
      ).rejects.toMatchObject({
        code: "TABLE_NOT_FOUND",
        message: "Table not found",
        statusCode: 404,
      });
      expect(mockColumnRepo.findByTableId).not.toHaveBeenCalled();
      expect(mockRowRepo.create).not.toHaveBeenCalled();
    });

    it("throws VALIDATION_ERROR when required cell is missing and has no default", async () => {
      const colsRequiredNoDefault = [
        {
          ...columns[0],
          isRequired: true,
          defaultValue: null,
        },
      ];
      mockTableRepo.findById.mockResolvedValue({ id: tableId });
      mockColumnRepo.findByTableId.mockResolvedValue(colsRequiredNoDefault);
      mockRowRepo.getMaxPosition.mockResolvedValue(-1);

      const service = new RowService(
        mockRowRepo as unknown as RowRepository,
        mockTableRepo as unknown as TableRepository,
        mockColumnRepo as unknown as ColumnRepository,
      );
      await expect(
        service.create(tableId, { cells: {} }),
      ).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
        statusCode: 400,
      });
      expect(mockRowRepo.create).not.toHaveBeenCalled();
    });
  });
});
