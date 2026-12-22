import { expect, test } from "@playwright/test";

test("owner creates a meeting type and a guest books it in the live application", async ({
  browser,
  baseURL,
}) => {
  const ownerContext = await browser.newContext();
  const guestContext = await browser.newContext();

  try {
    const ownerPage = await ownerContext.newPage();
    const guestPage = await guestContext.newPage();

    await ownerPage.goto(`${baseURL}/admin`);
    await expect(ownerPage.getByText("Пока нет созданных типов встреч.")).toBeVisible();
    await expect(ownerPage.getByText("Пока нет предстоящих записей.")).toBeVisible();

    await ownerPage.getByLabel("Идентификатор").fill("live-browser-e2e");
    await ownerPage.getByLabel("Название").fill("Браузерная встреча");
    await ownerPage.getByLabel("Описание").fill("Создано настоящим браузерным сценарием");
    await ownerPage.getByLabel("Длительность, минут").fill("30");
    await ownerPage.getByRole("button", { name: "Создать тип встречи" }).click();
    await expect(ownerPage.getByRole("status")).toContainText("Тип встречи создан");
    await expect(ownerPage.getByRole("heading", { name: "Браузерная встреча" })).toBeVisible();

    await guestPage.goto(`${baseURL}/booking`);
    await guestPage.getByRole("link", { name: "Выбрать Браузерная встреча" }).click();
    await expect(guestPage).toHaveURL(/\/booking\?meetingTypeId=live-browser-e2e$/);

    const availableSlots = guestPage
      .getByRole("region", { name: "Доступные слоты" })
      .getByRole("button");
    const firstAvailableSlot = availableSlots.first();
    await expect(firstAvailableSlot).toBeVisible();
    await firstAvailableSlot.click();

    await guestPage.getByLabel("Имя").fill("Тестовый гость");
    await guestPage.getByLabel("Email").fill("browser-e2e@example.com");
    await guestPage.getByRole("button", { name: "Подтвердить запись" }).click();

    const confirmation = guestPage.getByRole("status", { name: "Запись подтверждена" });
    await expect(confirmation).toContainText("Браузерная встреча");
    await expect(confirmation).toContainText("Тестовый гость");
    await expect(confirmation).toContainText("browser-e2e@example.com");

    await ownerPage.reload();
    const upcomingBookings = ownerPage.getByRole("region", { name: "Предстоящие записи" });
    await expect(upcomingBookings).toContainText("Браузерная встреча");
    await expect(upcomingBookings).toContainText("Тестовый гость");
    await expect(upcomingBookings).toContainText("browser-e2e@example.com");
  } finally {
    await Promise.all([ownerContext.close(), guestContext.close()]);
  }
});
