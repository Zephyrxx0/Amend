const isProduction = process.env.NODE_ENV === "production";

export function logInfo(context: string, data?: unknown): void {
  if (isProduction) {
    console.log(JSON.stringify({ level: 'info', context, data, timestamp: new Date().toISOString() }));
  } else {
    console.log(`[INFO] ${context}`, data !== undefined ? data : '');
  }
}

export function logWarn(context: string, data?: unknown): void {
  if (isProduction) {
    console.warn(JSON.stringify({ level: 'warn', context, data, timestamp: new Date().toISOString() }));
  } else {
    console.warn(`[WARN] ${context}`, data !== undefined ? data : '');
  }
}

export function logError(context: string, error: unknown): void {
  if (isProduction) {
    console.error(JSON.stringify({
      level: 'error',
      context,
      error: error instanceof Error ? { message: error.message, name: error.name, stack: error.stack } : error,
      timestamp: new Date().toISOString()
    }));
  } else {
    console.error(`[ERROR] ${context}`, error);
  }
}
