import { describe, expect, it } from "vitest";
import { STORE_MOTION } from "@/lib/motion";

describe("Requested interaction timing", () => {
  it("advances the carousel every five seconds", () => {
    expect(STORE_MOTION.autoAdvance).toBe(5000);
  });
  it("resets successful add feedback after 1.5 seconds", () => {
    expect(STORE_MOTION.feedbackReset).toBe(1500);
  });
});
