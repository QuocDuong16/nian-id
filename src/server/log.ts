type Level = "debug" | "info" | "warn" | "error";

const LEVEL_PRIORITY: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function minLevel(): number {
  const configured = process.env.LOG_LEVEL as Level | undefined;
  if (configured && configured in LEVEL_PRIORITY) return LEVEL_PRIORITY[configured];
  return process.env.NODE_ENV === "production" ? LEVEL_PRIORITY.info : LEVEL_PRIORITY.debug;
}

function serialize(value: unknown): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  return value;
}

function write(level: Level, message: string, fields: Record<string, unknown> = {}) {
  if (LEVEL_PRIORITY[level] < minLevel()) return;
  const record: Record<string, unknown> = {
    level,
    time: new Date().toISOString(),
    message,
  };
  for (const [key, value] of Object.entries(fields)) record[key] = serialize(value);
  // Console output is captured by Cloudflare Workers Logs with the request's
  // Ray ID, status, colo and duration attached automatically.
  const line = JSON.stringify(record);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  debug(message: string, fields?: Record<string, unknown>) {
    write("debug", message, fields);
  },
  info(message: string, fields?: Record<string, unknown>) {
    write("info", message, fields);
  },
  warn(message: string, fields?: Record<string, unknown>) {
    write("warn", message, fields);
  },
  error(message: string, fields?: Record<string, unknown>) {
    write("error", message, fields);
  },
};
