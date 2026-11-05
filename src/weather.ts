export type Unit = "c" | "f";

interface WeatherDescription {
  label: string;
  icon: string;
}

const WEATHER_CODES: Record<number, WeatherDescription> = {
  0: { label: "Céu limpo", icon: "☀️" },
  1: { label: "Principalmente limpo", icon: "🌤️" },
  2: { label: "Parcialmente nublado", icon: "⛅" },
  3: { label: "Nublado", icon: "☁️" },
  45: { label: "Névoa", icon: "🌫️" },
  48: { label: "Névoa com geada", icon: "🌫️" },
  51: { label: "Garoa leve", icon: "🌦️" },
  53: { label: "Garoa moderada", icon: "🌦️" },
  55: { label: "Garoa forte", icon: "🌧️" },
  56: { label: "Garoa congelante leve", icon: "🌧️" },
  57: { label: "Garoa congelante forte", icon: "🌧️" },
  61: { label: "Chuva leve", icon: "🌧️" },
  63: { label: "Chuva moderada", icon: "🌧️" },
  65: { label: "Chuva forte", icon: "🌧️" },
  66: { label: "Chuva congelante leve", icon: "🌧️" },
  67: { label: "Chuva congelante forte", icon: "🌧️" },
  71: { label: "Neve leve", icon: "🌨️" },
  73: { label: "Neve moderada", icon: "🌨️" },
  75: { label: "Neve forte", icon: "❄️" },
  77: { label: "Grãos de neve", icon: "❄️" },
  80: { label: "Pancadas de chuva leves", icon: "🌦️" },
  81: { label: "Pancadas de chuva moderadas", icon: "🌦️" },
  82: { label: "Pancadas de chuva fortes", icon: "🌧️" },
  85: { label: "Pancadas de neve leves", icon: "🌨️" },
  86: { label: "Pancadas de neve fortes", icon: "🌨️" },
  95: { label: "Trovoada", icon: "⛈️" },
  96: { label: "Trovoada com granizo leve", icon: "⛈️" },
  99: { label: "Trovoada com granizo forte", icon: "⛈️" },
};

export function describeWeather(code: number): WeatherDescription {
  return WEATHER_CODES[code] ?? { label: "Condição desconhecida", icon: "❓" };
}

export function convertTemperature(celsius: number, unit: Unit): number {
  return unit === "f" ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatTemperature(celsius: number, unit: Unit): string {
  const value = Math.round(convertTemperature(celsius, unit));
  return `${value}°${unit.toUpperCase()}`;
}

const KMH_TO_MPH = 0.621371;

export function convertWind(kmh: number, unit: Unit): number {
  return unit === "f" ? kmh * KMH_TO_MPH : kmh;
}

export function formatWind(kmh: number, unit: Unit): string {
  const value = Math.round(convertWind(kmh, unit));
  return `${value} ${unit === "f" ? "mph" : "km/h"}`;
}

const WIND_DIRECTIONS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"];

export function windDirection(degrees: number): string {
  const index = Math.round(degrees / 45) % WIND_DIRECTIONS.length;
  return WIND_DIRECTIONS[index] ?? "N";
}
