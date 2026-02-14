import { NextResponse } from "next/server";
import { readFileSync } from "fs";
import { join } from "path";

export async function GET() {
  try {
    const path = join(process.cwd(), "public", "openapi.yaml");
    const yaml = readFileSync(path, "utf-8");
    return new NextResponse(yaml, {
      headers: {
        "Content-Type": "application/x-yaml",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "OpenAPI spec not found" },
      { status: 404 },
    );
  }
}
