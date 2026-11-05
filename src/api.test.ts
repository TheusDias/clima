import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchForecast, searchPlace } from "./api";
import type { Place } from "./api";

const place: Place = {
  id: 1,
  name: "Springfield",
  latitude: -23.5,
  longitude: -46.6,
};

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

describe("api", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("repete falha de rede e retorna o sucesso", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(jsonResponse({ results: [place] }));
    vi.stubGlobal("fetch", fetchMock);

    const promise = searchPlace("Springfield");
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toMatchObject({ name: "Springfield" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("repete falha 5xx e retorna o sucesso", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, { status: 503 }))
      .mockResolvedValueOnce(jsonResponse({ results: [place] }));
    vi.stubGlobal("fetch", fetchMock);

    const promise = searchPlace("Springfield");
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toMatchObject({ name: "Springfield" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("não repete erro 4xx", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);

    const promise = searchPlace("Springfield");
    const assertion = expect(promise).rejects.toBeInstanceOf(ApiError);
    await vi.runAllTimersAsync();
    await assertion;

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("desiste após 3 tentativas", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, { status: 502 }));
    vi.stubGlobal("fetch", fetchMock);

    const promise = searchPlace("Springfield");
    const assertion = expect(promise).rejects.toThrow("502");
    await vi.runAllTimersAsync();
    await assertion;

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("propaga cancelamento sem tentar de novo", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const promise = searchPlace("Springfield", { signal: controller.signal });
    const assertion = expect(promise).rejects.toMatchObject({ name: "AbortError" });
    controller.abort();
    await assertion;

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("envia as coordenadas para o forecast", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        current: {},
        daily: {},
        timezone: "America/Sao_Paulo",
        timezone_abbreviation: "GMT-3",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await fetchForecast(place);

    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url).toContain("latitude=-23.5");
    expect(url).toContain("longitude=-46.6");
  });
});
