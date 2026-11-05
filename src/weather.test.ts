import { describe, expect, it } from "vitest";
import {
  convertTemperature,
  convertWind,
  describeWeather,
  formatTemperature,
  formatWind,
  windDirection,
} from "./weather";

describe("convertTemperature", () => {
  it("mantém celsius", () => {
    expect(convertTemperature(20, "c")).toBe(20);
  });

  it("converte para fahrenheit", () => {
    expect(convertTemperature(0, "f")).toBe(32);
    expect(convertTemperature(100, "f")).toBe(212);
    expect(convertTemperature(20, "f")).toBe(68);
  });
});

describe("formatTemperature", () => {
  it("arredonda e adiciona a unidade", () => {
    expect(formatTemperature(20.4, "c")).toBe("20°C");
    expect(formatTemperature(20.6, "c")).toBe("21°C");
    expect(formatTemperature(20, "f")).toBe("68°F");
  });
});

describe("describeWeather", () => {
  it("traduz códigos conhecidos", () => {
    expect(describeWeather(0)).toEqual({ label: "Céu limpo", icon: "☀️" });
    expect(describeWeather(95).label).toBe("Trovoada");
  });

  it("trata códigos desconhecidos", () => {
    expect(describeWeather(999).label).toBe("Condição desconhecida");
  });
});

describe("convertWind", () => {
  it("mantém km/h em celsius", () => {
    expect(convertWind(10, "c")).toBe(10);
  });

  it("converte km/h para mph", () => {
    expect(convertWind(10, "f")).toBeCloseTo(6.21, 2);
    expect(convertWind(100, "f")).toBeCloseTo(62.14, 2);
  });
});

describe("formatWind", () => {
  it("arredonda e adiciona a unidade", () => {
    expect(formatWind(10, "c")).toBe("10 km/h");
    expect(formatWind(10, "f")).toBe("6 mph");
    expect(formatWind(100, "f")).toBe("62 mph");
  });
});

describe("windDirection", () => {
  it("mapeia graus para pontos cardeais", () => {
    expect(windDirection(0)).toBe("N");
    expect(windDirection(90)).toBe("L");
    expect(windDirection(225)).toBe("SO");
    expect(windDirection(359)).toBe("N");
  });
});
