import { expect, it, vi } from "vitest";
import { ResilientWeatherCache, type WeatherCache } from "../cache";

const entry = { value: { ok: true }, fetchedAt: 1, expiresAt: 2 };

it("keeps forecasts available while the cache table is unavailable", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const offline = async () => {
    throw new Error("offline");
  };
  const cache = new ResilientWeatherCache({ get: offline, put: offline });
  expect(await cache.get("forecast:1:1")).toBeNull();
  await cache.put("forecast:1:1", entry);
  expect(await cache.get("forecast:1:1")).toEqual(entry);
  warn.mockRestore();
});

it("uses the shared cache when it works", async () => {
  const primary: WeatherCache = {
    get: vi.fn(async () => entry),
    put: vi.fn(async () => undefined),
  };
  const cache = new ResilientWeatherCache(primary);
  await cache.put("k", entry);
  expect(primary.put).toHaveBeenCalledWith("k", entry);
  expect(await cache.get("k")).toEqual(entry);
});
