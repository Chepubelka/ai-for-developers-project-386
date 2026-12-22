import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import App from "./App";

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
});

describe("App", () => {
  it("explains the service and links to the booking page", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: /хороший разговор начинается с удобного времени/i,
      }),
    ).toBeTruthy();

    expect(screen.getByRole("link", { name: /Подробнее о записи/i }).getAttribute("href")).toBe(
      "/booking",
    );
    expect(screen.getByRole("status").textContent).toContain("Онлайн-запись пока недоступна");
    expect(screen.getByText("Без долгой переписки")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Пример расписания" })).toBeTruthy();
    expect(screen.queryByText("Без аккаунта")).toBeNull();
    expect(screen.queryByText(/регистрац/i)).toBeNull();
    expect(screen.queryByText("API доступен")).toBeNull();
  });

  it("shows an informational placeholder on the booking route", () => {
    window.history.replaceState({}, "", "/booking");

    render(<App />);

    expect(screen.getByRole("heading", { name: "Запись на звонок" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Онлайн-запись пока недоступна");
    expect(screen.getByText("Понедельник — пятница")).toBeTruthy();
    expect(screen.getByText("09:00–17:00")).toBeTruthy();
    expect(screen.getByText("Europe/Moscow")).toBeTruthy();
    expect(screen.getByRole("link", { name: /На главную/i }).getAttribute("href")).toBe("/");
    expect(screen.queryByRole("button", { name: /подтвердить запись/i })).toBeNull();
  });
});
