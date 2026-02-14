import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/modules/common/errors";
import { AuthRepository } from "@/modules/auth/auth.repository";
import { AuthService } from "@/modules/auth/auth.service";
import { logger } from "@/lib/logger";

const authService = new AuthService(new AuthRepository());

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, password } = body ?? {};

    if (!name || !password) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "name and password are required",
          },
        },
        { status: 400 },
      );
    }

    const result = await authService.login(name, password);

    return NextResponse.json(
      {
        user: result.user,
        accessToken: result.accessToken,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    logger.error({ err: error }, "Login error");
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
