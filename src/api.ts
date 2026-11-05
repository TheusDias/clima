export interface Place {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

export interface CurrentWeather {
  time: string;
  temperature_2m: number;
  relative_humidity_2m: number;
  apparent_temperature: number;
  is_day: number;
  weather_code: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
}

export interface DailyWeather {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
}

export interface Forecast {
  current: CurrentWeather;
  daily: DailyWeather;
  timezone: string;
  timezone_abbreviation: string;
}

interface GeocodingResponse {
  results?: Place[];
}

export interface RequestOptions {
  signal?: AbortSignal;
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const MAX_ATTEMPTS = 3;
const RETRY_BASE_DELAY_MS = 300;

function abortReason(signal?: AbortSignal): unknown {
  return signal?.reason ?? new DOMException("Operação cancelada.", "AbortError");
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortReason(signal));
      return;
    }

    const timeoutId = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort(): void {
      clearTimeout(timeoutId);
      reject(abortReason(signal));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function getJson<T>(url: URL, options: RequestOptions = {}): Promise<T> {
  const { signal } = options;
  let lastError: unknown = new ApiError("Não foi possível carregar os dados.");

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    if (signal?.aborted) {
      throw abortReason(signal);
    }

    let response: Response;

    try {
      response = await fetch(url, { signal });
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) {
        throw error;
      }

      lastError = new ApiError("Não foi possível conectar. Verifique sua internet.");
      if (attempt === MAX_ATTEMPTS) {
        throw lastError;
      }

      await delay(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1), signal);
      continue;
    }

    if (response.ok) {
      return (await response.json()) as T;
    }

    lastError = new ApiError(
      `A API respondeu com erro (${response.status}). Tente novamente.`,
    );
    const retryable = response.status >= 500 || response.status === 429;

    if (!retryable || attempt === MAX_ATTEMPTS) {
      throw lastError;
    }

    await delay(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1), signal);
  }

  throw lastError;
}

export async function searchPlace(
  query: string,
  options: RequestOptions = {},
): Promise<Place> {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set("name", query);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "pt");
  url.searchParams.set("format", "json");

  const data = await getJson<GeocodingResponse>(url, options);
  const place = data.results?.[0];

  if (!place) {
    throw new ApiError("Cidade não encontrada. Tente outro nome.");
  }

  return place;
}

export async function fetchForecast(
  place: Place,
  options: RequestOptions = {},
): Promise<Forecast> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", String(place.latitude));
  url.searchParams.set("longitude", String(place.longitude));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
    ].join(","),
  );
  url.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min");
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");

  return getJson<Forecast>(url, options);
}
