import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import App from "./App";
import { createMeetingType, listMeetingTypes } from "./meeting-types-api";

vi.mock("./meeting-types-api", () => ({
  createMeetingType: vi.fn(),
  listMeetingTypes: vi.fn(),
}));

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
});

beforeEach(() => {
  vi.clearAllMocks();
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

  it("lets the owner create and view a meeting type", async () => {
    vi.mocked(listMeetingTypes).mockResolvedValue([
      {
        id: "existing",
        name: "Existing type",
        description: "",
        durationMinutes: 45,
      },
    ]);
    vi.mocked(createMeetingType).mockResolvedValue({
      id: "intro-call",
      name: "Intro call",
      description: "A short introduction",
      durationMinutes: 30,
    });
    window.history.replaceState({}, "", "/admin");

    render(<App />);

    expect(await screen.findByRole("heading", { name: /управление типами встреч/i })).toBeTruthy();
    expect(await screen.findByText("Existing type")).toBeTruthy();
    expect(listMeetingTypes).toHaveBeenCalledOnce();
    fireEvent.change(screen.getByLabelText("Идентификатор"), { target: { value: "intro-call" } });
    fireEvent.change(screen.getByLabelText("Название"), {
      target: { value: "  Intro call  " },
    });
    fireEvent.change(screen.getByLabelText("Описание"), {
      target: { value: "A short introduction" },
    });
    fireEvent.change(screen.getByLabelText("Длительность, минут"), {
      target: { value: "30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    await waitFor(() => {
      expect(createMeetingType).toHaveBeenCalledWith({
        id: "intro-call",
        name: "Intro call",
        description: "A short introduction",
        durationMinutes: 30,
      });
    });
    expect(await screen.findByText("Intro call")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Тип встречи создан");
  });

  it("shows field errors when the API rejects a duplicate identifier", async () => {
    vi.mocked(listMeetingTypes).mockResolvedValue([]);
    vi.mocked(createMeetingType).mockRejectedValue({
      message: "Тип встречи с таким идентификатором уже существует.",
      fields: { id: "Выберите уникальный идентификатор." },
    });
    window.history.replaceState({}, "", "/admin");

    render(<App />);

    await screen.findByText("Пока нет созданных типов встреч.");
    fireEvent.change(screen.getByLabelText("Идентификатор"), { target: { value: "intro-call" } });
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Intro call" } });
    fireEvent.change(screen.getByLabelText("Длительность, минут"), {
      target: { value: "30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Создать тип встречи" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Тип встречи с таким идентификатором уже существует.",
    );
    expect(screen.getByText("Выберите уникальный идентификатор.")).toBeTruthy();
  });
});
