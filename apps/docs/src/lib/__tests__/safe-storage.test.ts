import { afterEach, describe, expect, it } from "vitest";
import { readStorage, removeStorage, writeStorage } from "../safe-storage";

const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

function securityError(): DOMException {
  return new DOMException("The operation is insecure.", "SecurityError");
}

/** Replace `localStorage` with a plain object whose methods are the given ones. */
function useStorage(methods: Record<string, (...args: string[]) => unknown>) {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get: () => methods,
  });
}

afterEach(() => {
  if (original) Object.defineProperty(globalThis, "localStorage", original);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

describe("safe storage", () => {
  it("reads, writes and removes through a working store", () => {
    const map = new Map<string, string>();
    useStorage({
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => map.set(key, value),
      removeItem: (key) => map.delete(key),
    });
    expect(readStorage("k")).toBeNull();
    writeStorage("k", "v");
    expect(readStorage("k")).toBe("v");
    removeStorage("k");
    expect(readStorage("k")).toBeNull();
  });

  it("answers null when getItem throws", () => {
    useStorage({
      getItem: () => {
        throw securityError();
      },
    });
    expect(readStorage("k")).toBeNull();
  });

  it("drops the write when setItem or removeItem throws", () => {
    useStorage({
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
      removeItem: () => {
        throw securityError();
      },
    });
    expect(() => writeStorage("k", "v")).not.toThrow();
    expect(() => removeStorage("k")).not.toThrow();
  });

  it("survives the localStorage property itself throwing", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw securityError();
      },
    });
    expect(readStorage("k")).toBeNull();
    expect(() => writeStorage("k", "v")).not.toThrow();
    expect(() => removeStorage("k")).not.toThrow();
  });
});
