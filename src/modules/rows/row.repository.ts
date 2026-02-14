import prisma from "@/lib/prisma";

export type CreateRowData = {
  tableId: string;
  position: number;
  createdBy?: string | null;
};

export type CreateCellData = {
  tableId: string;
  rowId: string;
  columnId: string;
  value: unknown;
  updatedBy?: string | null;
};

export type UpdateRowData = {
  position?: number;
};

export class RowRepository {
  async findById(id: string) {
    return prisma.row.findUnique({
      where: { id },
      include: {
        cells: {
          include: { column: true },
        },
      },
    });
  }

  async findByIdForTable(id: string, tableId: string) {
    return prisma.row.findFirst({
      where: { id, tableId },
      include: {
        cells: {
          include: { column: true },
        },
      },
    });
  }

  async findByTableId(tableId: string) {
    return prisma.row.findMany({
      where: { tableId },
      orderBy: { position: "asc" },
      include: {
        cells: {
          include: { column: true },
        },
      },
    });
  }

  async getMaxPosition(tableId: string): Promise<number> {
    const result = await prisma.row.aggregate({
      where: { tableId },
      _max: { position: true },
    });
    return result._max.position ?? -1;
  }

  async create(data: CreateRowData) {
    return prisma.row.create({
      data: {
        tableId: data.tableId,
        position: data.position,
        createdBy: data.createdBy ?? undefined,
      },
      include: {
        cells: { include: { column: true } },
      },
    });
  }

  async update(id: string, data: UpdateRowData) {
    return prisma.row.update({
      where: { id },
      data: {
        ...(data.position !== undefined && { position: data.position }),
      },
      include: {
        cells: { include: { column: true } },
      },
    });
  }

  async createCells(cells: CreateCellData[]) {
    if (cells.length === 0) return [];
    return prisma.cell.createManyAndReturn({
      data: cells.map((c) => ({
        tableId: c.tableId,
        rowId: c.rowId,
        columnId: c.columnId,
        value: c.value as object,
        updatedBy: c.updatedBy ?? undefined,
      })),
    });
  }

  async upsertCell(
    rowId: string,
    columnId: string,
    data: { tableId: string; value: unknown; updatedBy?: string | null },
  ) {
    return prisma.cell.upsert({
      where: {
        rowId_columnId: { rowId, columnId },
      },
      create: {
        tableId: data.tableId,
        rowId,
        columnId,
        value: data.value as object,
        updatedBy: data.updatedBy ?? undefined,
      },
      update: {
        value: data.value as object,
        updatedBy: data.updatedBy ?? undefined,
        version: { increment: 1 },
      },
    });
  }

  async deleteById(id: string) {
    return prisma.row.delete({
      where: { id },
    });
  }
}
