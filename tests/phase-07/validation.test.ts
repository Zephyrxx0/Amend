import { describe, it } from "vitest";

describe("Input Validation", () => {
  it.todo("lat within -90..90 -> valid");
  it.todo("lat outside bounds -> invalid");
  it.todo("lng within -180..180 -> valid");
  it.todo("lng outside bounds -> invalid");
  it.todo("base64 payload within 20MB -> valid");
  it.todo("base64 payload exceeds 20MB -> invalid");
});
