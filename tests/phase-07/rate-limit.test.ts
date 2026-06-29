import { describe, it } from "vitest";

describe("Rate Limiter", () => {
  it.todo("requests within limit -> allowed");
  it.todo("requests exceeding limit -> 429");
  it.todo("window resets after TTL expires");
});
