import { describe, it, expect } from "vitest";
import { RateLimiter, ConcurrencyGate, checkAll } from "./ratelimit";

describe("RateLimiter", () => {
  const rule = { limit: 3, windowMs: 60_000 };

  it("تا سقف اجازه می‌دهد و بعد رد می‌کند", () => {
    const rl = new RateLimiter(rule);
    expect(rl.check("a", 0).ok).toBe(true);
    expect(rl.check("a", 1000).ok).toBe(true);
    expect(rl.check("a", 2000).ok).toBe(true);
    expect(rl.check("a", 3000).ok).toBe(false);
  });

  it("زمان انتظار درست محاسبه می‌شود", () => {
    const rl = new RateLimiter(rule);
    rl.check("a", 0);
    rl.check("a", 1000);
    rl.check("a", 2000);
    expect(rl.check("a", 10_000).retryAfterSec).toBe(50);
  });

  it("بعد از گذشت پنجره دوباره مجاز می‌شود", () => {
    const rl = new RateLimiter(rule);
    for (let i = 0; i < 3; i++) rl.check("a", 0);
    expect(rl.check("a", 30_000).ok).toBe(false);
    expect(rl.check("a", 61_000).ok).toBe(true);
  });

  it("کلیدهای مختلف مستقل‌اند", () => {
    const rl = new RateLimiter({ limit: 1, windowMs: 60_000 });
    expect(rl.check("a", 0).ok).toBe(true);
    expect(rl.check("b", 0).ok).toBe(true);
    expect(rl.check("a", 1).ok).toBe(false);
  });

  it("تعداد کلیدها از maxKeys بیشتر نمی‌شود", () => {
    const rl = new RateLimiter(rule, 10);
    for (let i = 0; i < 50; i++) rl.check(`k${i}`, i);
    // @ts-expect-error دسترسی به فیلد خصوصی فقط برای تست
    expect(rl.hits.size).toBeLessThanOrEqual(10);
  });
});

describe("checkAll", () => {
  it("اگر یکی از محدودکننده‌ها رد کند، رد می‌شود", () => {
    const minute = new RateLimiter({ limit: 2, windowMs: 60_000 });
    const hour = new RateLimiter({ limit: 100, windowMs: 3_600_000 });
    expect(checkAll([minute, hour], "ip", 0).ok).toBe(true);
    expect(checkAll([minute, hour], "ip", 1).ok).toBe(true);
    expect(checkAll([minute, hour], "ip", 2).ok).toBe(false);
  });
});

describe("ConcurrencyGate", () => {
  it("بیشتر از سقف اجازه‌ی ورود نمی‌دهد و با release آزاد می‌شود", () => {
    const gate = new ConcurrencyGate(2);
    const r1 = gate.tryEnter();
    const r2 = gate.tryEnter();
    expect(r1).not.toBeNull();
    expect(r2).not.toBeNull();
    expect(gate.tryEnter()).toBeNull();
    r1!();
    expect(gate.tryEnter()).not.toBeNull();
  });
  it("release دوباره‌ی یک ورودی اثر اضافه ندارد", () => {
    const gate = new ConcurrencyGate(1);
    const r = gate.tryEnter()!;
    r();
    r();
    expect(gate.tryEnter()).not.toBeNull();
    expect(gate.tryEnter()).toBeNull();
  });
});