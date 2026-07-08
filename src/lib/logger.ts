const isProduction = process.env.NODE_ENV === "production";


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
