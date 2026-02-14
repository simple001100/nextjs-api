import pino from "pino";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Единый логгер приложения.
 * - В development: читаемый вывод (pino-pretty).
 * - В production: JSON для парсинга в системах сбора логов (ELK, Datadog и т.д.).
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isDev ? "debug" : "info"),
  ...(isDev
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:HH:MM:ss",
            ignore: "pid,hostname",
          },
        },
      }
    : {
        formatters: {
          level: (label) => ({ level: label }),
        },
      }),
});

export type Logger = typeof logger;
