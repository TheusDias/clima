import "./styles.css";
import {
  ApiError,
  fetchForecast,
  isAbortError,
  searchPlace,
  type Forecast,
  type Place,
} from "./api";
import {
  describeWeather,
  formatTemperature,
  formatWind,
  windDirection,
  type Unit,
} from "./weather";

const UNIT_KEY = "clima:unit";
const LAST_QUERY_KEY = "clima:last-query";
const DEFAULT_CITY = "São Paulo";

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Elemento #${id} não encontrado.`);
  }
  return element as T;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Armazenamento indisponível (modo privado): o app continua funcionando.
  }
}

const form = getElement<HTMLFormElement>("search-form");
const input = getElement<HTMLInputElement>("city-input");
const submitButton = form.querySelector<HTMLButtonElement>("button[type='submit']");
const unitToggle = getElement<HTMLButtonElement>("unit-toggle");
const status = getElement<HTMLParagraphElement>("status");
const skeleton = getElement<HTMLElement>("skeleton");
const weatherSection = getElement<HTMLElement>("weather");
const currentIcon = getElement<HTMLSpanElement>("current-icon");
const locationElement = getElement<HTMLParagraphElement>("location");
const conditionElement = getElement<HTMLParagraphElement>("condition");
const temperatureElement = getElement<HTMLParagraphElement>("temperature");
const apparentElement = getElement<HTMLParagraphElement>("apparent");
const humidityElement = getElement<HTMLElement>("humidity");
const windElement = getElement<HTMLElement>("wind");
const updatedElement = getElement<HTMLElement>("updated");
const forecastList = getElement<HTMLDivElement>("forecast-list");

let unit: Unit = readStorage(UNIT_KEY) === "f" ? "f" : "c";
let currentPlace: Place | null = null;
let currentForecast: Forecast | null = null;
let activeController: AbortController | null = null;
let latestRequestId = 0;

function setStatus(message: string, kind: "info" | "error" = "info"): void {
  status.textContent = message;
  status.classList.toggle("error", kind === "error");
}

function setLoading(loading: boolean): void {
  skeleton.hidden = !loading;
  weatherSection.hidden = true;
  if (submitButton) {
    submitButton.disabled = loading;
  }
}

function updateUnitButton(): void {
  unitToggle.textContent = `°${unit.toUpperCase()}`;
  unitToggle.setAttribute(
    "aria-label",
    unit === "c" ? "Mudar para Fahrenheit e mph" : "Mudar para Celsius e km/h",
  );
}

function formatDay(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "short" })
    .format(date)
    .replace(".", "");
  const dayMonth = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
  return `${weekday} ${dayMonth}`;
}

function render(): void {
  if (!currentForecast || !currentPlace) {
    return;
  }

  const { current, daily } = currentForecast;
  const description = describeWeather(current.weather_code);

  currentIcon.textContent = description.icon;
  locationElement.textContent = [currentPlace.name, currentPlace.admin1, currentPlace.country]
    .filter(Boolean)
    .join(", ");
  conditionElement.textContent = description.label;
  temperatureElement.textContent = formatTemperature(current.temperature_2m, unit);
  apparentElement.textContent = `Sensação de ${formatTemperature(current.apparent_temperature, unit)}`;
  humidityElement.textContent = `${current.relative_humidity_2m}%`;
  windElement.textContent = `${formatWind(current.wind_speed_10m, unit)} ${windDirection(current.wind_direction_10m)}`;
  updatedElement.textContent = current.time.slice(11, 16);

  forecastList.replaceChildren();

  daily.time.forEach((isoDate, index) => {
    const code = daily.weather_code[index] ?? 0;
    const max = daily.temperature_2m_max[index] ?? 0;
    const min = daily.temperature_2m_min[index] ?? 0;
    const day = describeWeather(code);
    const dayLabel = formatDay(isoDate);

    const card = document.createElement("article");
    card.className = "forecast-day";
    card.setAttribute(
      "aria-label",
      `${dayLabel}: ${day.label}, máxima de ${formatTemperature(max, unit)} e mínima de ${formatTemperature(min, unit)}.`,
    );

    const weekday = document.createElement("p");
    weekday.className = "forecast-weekday";
    weekday.textContent = dayLabel;

    const icon = document.createElement("span");
    icon.className = "forecast-icon";
    icon.textContent = day.icon;
    icon.setAttribute("aria-hidden", "true");

    const temps = document.createElement("p");
    temps.className = "forecast-temps";
    const maxElement = document.createElement("span");
    maxElement.textContent = formatTemperature(max, unit);
    const minElement = document.createElement("span");
    minElement.className = "muted";
    minElement.textContent = formatTemperature(min, unit);
    temps.append(maxElement, document.createTextNode(" / "), minElement);

    card.append(weekday, icon, temps);
    forecastList.append(card);
  });

  weatherSection.hidden = false;
}

async function search(query: string): Promise<void> {
  activeController?.abort();

  const controller = new AbortController();
  activeController = controller;
  const requestId = ++latestRequestId;

  setStatus("Buscando previsão...");
  setLoading(true);
  currentPlace = null;
  currentForecast = null;

  try {
    const place = await searchPlace(query, { signal: controller.signal });
    const forecast = await fetchForecast(place, { signal: controller.signal });

    if (requestId !== latestRequestId) {
      return;
    }

    currentPlace = place;
    currentForecast = forecast;
    writeStorage(LAST_QUERY_KEY, query);
    setStatus("");
    setLoading(false);
    render();
  } catch (error) {
    if (isAbortError(error) || requestId !== latestRequestId) {
      return;
    }

    const message =
      error instanceof ApiError ? error.message : "Algo deu errado. Tente novamente.";
    setStatus(message, "error");
    setLoading(false);
  } finally {
    if (requestId === latestRequestId) {
      activeController = null;
    }
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (query) {
    void search(query);
  }
});

unitToggle.addEventListener("click", () => {
  unit = unit === "c" ? "f" : "c";
  writeStorage(UNIT_KEY, unit);
  updateUnitButton();
  render();
});

const initialQuery = readStorage(LAST_QUERY_KEY) ?? DEFAULT_CITY;
input.value = initialQuery;
updateUnitButton();
void search(initialQuery);
