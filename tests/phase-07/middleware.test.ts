import { describe, it } from "vitest";

describe("Middleware Auth Gating", () => {
  it.todo("requests to /api/heatmap GET pass through without session");
  it.todo("requests to /api/issues POST without session -> 401");
  it.todo("requests to /api/issues POST with session -> pass through");
  it.todo("requests to /repairer without session -> redirect to /");
  it.todo("requests to /repairer with session -> pass through");
});
