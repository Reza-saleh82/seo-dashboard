import { describe, it, expect } from "vitest";
import { isPrivateIp } from "./fetcher";

describe("isPrivateIp", () => {
  it("آی‌پی‌های داخلی را رد می‌کند", () => {
    for (const ip of ["127.0.0.1", "10.0.0.5", "192.168.1.1", "169.254.169.254", "::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateIp(ip)).toBe(true);
    }
  });
  it("آی‌پی عمومی را قبول می‌کند", () => {
    expect(isPrivateIp("8.8.8.8")).toBe(false);
  });
});