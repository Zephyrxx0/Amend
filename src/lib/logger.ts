const isProduction = process.env.NODE_ENV === "production";

export function logError(context: string, error: unknown): void {
  if (isProduction) {
    console.error(`${context} ${error instanceof Error ? error.constructor.name : typeof error}`);
  } else {
    console.error(context, error);
  }
}
