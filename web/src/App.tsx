import {
  useEffect,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type PropsWithChildren,
} from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, Clock3, Sparkles } from "lucide-react";

import { buttonVariants } from "./components/ui/button";
import type {
  AvailabilityResponse,
  AvailabilitySlot,
  BookingErrorResponse,
  BookingResponse,
  CreateMeetingTypeRequest,
  ErrorResponse,
  MeetingTypeResponse,
} from "./client";
import { getAvailability } from "./availability-api";
import { createBooking, listUpcomingBookings } from "./bookings-api";
import { createMeetingType, listGuestMeetingTypes, listMeetingTypes } from "./meeting-types-api";

const weekdays = ["ПН", "ВТ", "СР", "ЧТ", "ПТ"];

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";

  if (pathname === "/booking") {
    return <BookingPage />;
  }
  if (pathname === "/admin") {
    return <AdminPage />;
  }
  return <HomePage />;
}

function SiteFrame({ children }: PropsWithChildren) {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-40 size-[30rem] rounded-full bg-primary/5 blur-3xl"
      />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <a
            className="inline-flex items-center gap-3 font-semibold tracking-tight"
            href="/"
            aria-label="Календарь звонков — главная"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <CalendarDays aria-hidden="true" size={20} />
            </span>
            <span className="text-base">Календарь звонков</span>
          </a>
          <a
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
            href="/admin"
          >
            Для владельца
          </a>
        </header>

        {children}

        <footer className="flex flex-col gap-2 border-t border-border py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Запись на звонок — без лишних шагов.</span>
          <span>Демо-режим · данные исчезнут после перезапуска процесса</span>
        </footer>
      </div>
    </main>
  );
}

function HomePage() {
  return (
    <SiteFrame>
      <section className="grid flex-1 items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <div className="max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground shadow-sm">
            <Sparkles aria-hidden="true" className="text-primary" size={15} />
            Просто договориться о встрече
          </div>

          <h1 className="text-balance text-5xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl">
            Хороший разговор начинается с <span className="text-primary">удобного времени.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
            Сервис записи на звонок поможет выбрать тип встречи и подходящее время — без долгой
            переписки.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a className={buttonVariants()} href="/booking">
              Выбрать тип встречи
              <ArrowUpRight aria-hidden="true" size={16} />
            </a>
            <p
              className="inline-flex items-center gap-2 text-sm text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              <Clock3 aria-hidden="true" size={16} />
              Запись доступна в демо-режиме
            </p>
          </div>

          <div className="mt-12 flex flex-wrap gap-x-7 gap-y-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="text-primary" size={16} />
              Без долгой переписки
            </span>
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="text-primary" size={16} />
              Часовой пояс Москвы
            </span>
            <span className="inline-flex items-center gap-2">
              <Check aria-hidden="true" className="text-primary" size={16} />
              Только свободное время
            </span>
          </div>
        </div>

        <SchedulePreview />
      </section>
    </SiteFrame>
  );
}

function AdminPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingTypeResponse[]>([]);
  const [upcomingBookings, setUpcomingBookings] = useState<BookingResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [areBookingsLoading, setAreBookingsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [bookingsLoadError, setBookingsLoadError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ErrorResponse["fields"]>({});
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    listMeetingTypes()
      .then((items) => {
        if (active) {
          setMeetingTypes(items);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError("Не удалось загрузить типы встреч. Попробуйте обновить страницу.");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    listUpcomingBookings()
      .then((items) => {
        if (active) {
          setUpcomingBookings(items);
        }
      })
      .catch(() => {
        if (active) {
          setBookingsLoadError(
            "Не удалось загрузить предстоящие записи. Попробуйте обновить страницу.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setAreBookingsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const request: CreateMeetingTypeRequest = {
      id: String(formData.get("id")),
      name: String(formData.get("name")).trim(),
      description: String(formData.get("description")),
      durationMinutes: Number(formData.get("durationMinutes")),
    };

    setIsSaving(true);
    setErrorMessage("");
    setFieldErrors({});
    setSuccessMessage("");
    try {
      const createdMeetingType = await createMeetingType(request);
      setMeetingTypes((existing) => [createdMeetingType, ...existing]);
      setSuccessMessage("Тип встречи создан.");
      form.reset();
    } catch (error) {
      const apiError = error as ErrorResponse;
      setErrorMessage(apiError.message || "Не удалось создать тип встречи. Попробуйте ещё раз.");
      setFieldErrors(apiError.fields ?? {});
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SiteFrame>
      <section className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <p className="mb-3 text-sm font-medium text-primary">Административная часть</p>
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl">
            Управление типами встреч
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
            Создайте формат звонка — он сохранится в памяти процесса и будет доступен для
            дальнейшего использования.
          </p>
          <p className="mt-4 rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
            Демо-режим: административная часть не защищена входом и подходит только для доверенной
            среды.
          </p>

          <section aria-labelledby="upcoming-bookings-heading" className="mt-10">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold" id="upcoming-bookings-heading">
                  Предстоящие записи
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Время указано для Europe/Moscow
                </p>
              </div>
              <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                {upcomingBookings.length}
              </span>
            </div>
            {areBookingsLoading ? (
              <p
                className="rounded-2xl border border-border p-5 text-sm text-muted-foreground"
                role="status"
              >
                Загружаем предстоящие записи…
              </p>
            ) : bookingsLoadError ? (
              <p
                className="rounded-2xl border border-destructive/30 p-5 text-sm text-destructive"
                role="alert"
              >
                {bookingsLoadError}
              </p>
            ) : upcomingBookings.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                Пока нет предстоящих записей.
              </p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {upcomingBookings.map((booking) => (
                  <li
                    className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                    key={`${booking.meetingTypeId}-${booking.startsAt}-${booking.email}`}
                  >
                    <h3 className="font-semibold">{booking.meetingTypeName}</h3>
                    <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-muted-foreground">Гость</dt>
                        <dd className="mt-1 font-medium">{booking.name}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Email</dt>
                        <dd className="mt-1 font-medium">{booking.email}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Начало</dt>
                        <dd className="mt-1 font-medium">
                          {formatMoscowDateTime(booking.startsAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Окончание</dt>
                        <dd className="mt-1 font-medium">{formatMoscowDateTime(booking.endsAt)}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <form
              className="h-fit space-y-5 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
              onSubmit={handleSubmit}
            >
              <h2 className="text-xl font-semibold">Новый тип встречи</h2>
              <Field
                error={fieldErrors?.id}
                id="meeting-type-id"
                label="Идентификатор"
                maxLength={64}
                name="id"
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                placeholder="intro-call"
                required
              />
              <Field
                error={fieldErrors?.name}
                id="meeting-type-name"
                label="Название"
                name="name"
                placeholder="Знакомство"
                required
              />
              <label
                className="block space-y-2 text-sm font-medium"
                htmlFor="meeting-type-description"
              >
                Описание
                <textarea
                  aria-describedby={
                    fieldErrors?.description ? "meeting-type-description-error" : undefined
                  }
                  aria-invalid={Boolean(fieldErrors?.description)}
                  className="min-h-28 w-full resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  id="meeting-type-description"
                  maxLength={500}
                  name="description"
                  placeholder="Кратко опишите формат встречи"
                />
                <FieldError error={fieldErrors?.description} id="meeting-type-description-error" />
              </label>
              <Field
                error={fieldErrors?.durationMinutes}
                id="meeting-type-duration"
                label="Длительность, минут"
                max={480}
                min={15}
                name="durationMinutes"
                required
                step={1}
                type="number"
              />

              {errorMessage ? (
                <p
                  className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                  role="alert"
                >
                  {errorMessage}
                </p>
              ) : null}
              {successMessage ? (
                <p className="text-sm font-medium text-primary" role="status">
                  {successMessage}
                </p>
              ) : null}
              <button className={`${buttonVariants()} w-full`} disabled={isSaving} type="submit">
                {isSaving ? "Сохраняем…" : "Создать тип встречи"}
              </button>
            </form>

            <section aria-labelledby="meeting-types-heading">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold" id="meeting-types-heading">
                  Созданные типы встреч
                </h2>
                <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                  {meetingTypes.length}
                </span>
              </div>
              {isLoading ? (
                <p
                  className="rounded-2xl border border-border p-5 text-sm text-muted-foreground"
                  role="status"
                >
                  Загружаем типы встреч…
                </p>
              ) : loadError ? (
                <p
                  className="rounded-2xl border border-destructive/30 p-5 text-sm text-destructive"
                  role="alert"
                >
                  {loadError}
                </p>
              ) : meetingTypes.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                  Пока нет созданных типов встреч.
                </p>
              ) : (
                <ul className="space-y-3">
                  {meetingTypes.map((meetingType) => (
                    <li
                      className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                      key={meetingType.id}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-semibold">{meetingType.name}</h3>
                          <code className="mt-1 block text-xs text-muted-foreground">
                            {meetingType.id}
                          </code>
                        </div>
                        <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                          {meetingType.durationMinutes} мин
                        </span>
                      </div>
                      {meetingType.description ? (
                        <p className="mt-3 text-sm leading-6 text-muted-foreground">
                          {meetingType.description}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}

type FieldProps = {
  error?: string;
  id: string;
  label: string;
  name: string;
  type?: "number" | "text";
} & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "max" | "maxLength" | "min" | "pattern" | "placeholder" | "required" | "step"
>;

function Field({ error, id, label, name, type = "text", ...inputProps }: FieldProps) {
  const errorID = `${id}-error`;
  return (
    <label className="block space-y-2 text-sm font-medium" htmlFor={id}>
      {label}
      <input
        aria-describedby={error ? errorID : undefined}
        aria-invalid={Boolean(error)}
        className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
        id={id}
        name={name}
        type={type}
        {...inputProps}
      />
      <FieldError error={error} id={errorID} />
    </label>
  );
}

function FieldError({ error, id }: { error?: string; id: string }) {
  return error ? (
    <span className="block text-xs font-normal text-destructive" id={id}>
      {error}
    </span>
  ) : null;
}

function SchedulePreview() {
  return (
    <section
      aria-labelledby="schedule-preview-title"
      className="mx-auto w-full max-w-md rounded-3xl border border-border bg-card p-5 shadow-[0_24px_80px_-36px_hsl(var(--foreground)/0.28)] sm:p-7"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Календарь звонков</p>
          <h2 id="schedule-preview-title" className="mt-1 text-2xl font-semibold tracking-tight">
            Пример расписания
          </h2>
        </div>
        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CalendarDays aria-hidden="true" size={21} />
        </span>
      </div>

      <div className="mt-7 rounded-2xl bg-muted/60 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Будни</span>
          <span className="text-xs text-muted-foreground">Europe/Moscow</span>
        </div>
        <div aria-label="Дни недели" className="mt-4 grid grid-cols-5 gap-2">
          {weekdays.map((day) => (
            <div className="rounded-xl bg-card px-1 py-3 text-center" key={day}>
              <p className="text-[10px] font-medium text-muted-foreground">{day}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Clock3 aria-hidden="true" size={18} />
          </span>
          <div>
            <p className="text-sm font-medium">Удобный график</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Пн–Пт · 09:00–17:00</p>
          </div>
        </div>
        <p className="rounded-2xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
          Иллюстрация: реальные свободные слоты пока не отображаются.
        </p>
      </div>
    </section>
  );
}

function BookingPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingTypeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [isAvailabilityLoading, setIsAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [isBookingFormVisible, setIsBookingFormVisible] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingFieldErrors, setBookingFieldErrors] = useState<BookingErrorResponse["fields"]>({});
  const [confirmation, setConfirmation] = useState<BookingResponse | null>(null);

  useEffect(() => {
    let active = true;
    listGuestMeetingTypes()
      .then((items) => {
        if (active) {
          setMeetingTypes(items);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError("Не удалось загрузить каталог типов встреч. Попробуйте обновить страницу.");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedMeetingTypeId = new URLSearchParams(window.location.search).get("meetingTypeId");
  const selectedMeetingType = meetingTypes.find(
    (meetingType) => meetingType.id === selectedMeetingTypeId,
  );

  useEffect(() => {
    if (!selectedMeetingType) {
      return;
    }

    let active = true;
    setAvailability(null);
    setAvailabilityError("");
    setSelectedSlot(null);
    setIsBookingFormVisible(false);
    setConfirmation(null);
    setIsAvailabilityLoading(true);
    getAvailability(selectedMeetingType.id)
      .then((result) => {
        if (active) {
          setAvailability(result);
        }
      })
      .catch(() => {
        if (active) {
          setAvailabilityError(
            "Не удалось загрузить свободные слоты. Попробуйте обновить страницу.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsAvailabilityLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedMeetingType]);

  async function handleBookingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMeetingType || !selectedSlot) {
      return;
    }

    setIsBooking(true);
    setBookingError("");
    setBookingFieldErrors({});
    try {
      const result = await createBooking({
        meetingTypeId: selectedMeetingType.id,
        startsAt: selectedSlot.startsAt,
        name: guestName.trim(),
        email: guestEmail.trim(),
      });
      setConfirmation(result);
      setSelectedSlot(null);
      setIsBookingFormVisible(false);
    } catch (error) {
      const apiError = error as BookingErrorResponse;
      setBookingError(
        apiError.message ||
          "Не удалось создать бронирование. Проверьте данные и попробуйте ещё раз.",
      );
      setBookingFieldErrors(apiError.fields ?? {});
      if (apiError.code === "slot_unavailable") {
        setSelectedSlot(null);
        setIsAvailabilityLoading(true);
        setAvailabilityError("");
        try {
          setAvailability(await getAvailability(selectedMeetingType.id));
        } catch {
          setAvailabilityError("Не удалось обновить слоты. Попробуйте обновить страницу.");
        } finally {
          setIsAvailabilityLoading(false);
        }
      }
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <SiteFrame>
      <section className="flex-1 py-12 sm:py-16">
        <div className="mx-auto w-full max-w-4xl">
          <p className="mb-3 text-sm font-medium text-primary">Для гостя</p>
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl">
            Выберите тип встречи
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
            Выберите подходящий формат звонка. В карточке указаны описание и длительность встречи.
          </p>
          <p className="mt-4 rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
            Демо-режим: бронирования хранятся в памяти процесса и будут потеряны после его
            перезапуска.
          </p>
          {selectedMeetingType ? (
            <p
              className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-medium"
              role="status"
              aria-live="polite"
            >
              Тип встречи «{selectedMeetingType.name}» выбран.
            </p>
          ) : null}

          <section aria-labelledby="guest-meeting-types-heading" className="mt-10">
            <h2 className="mb-4 text-xl font-semibold" id="guest-meeting-types-heading">
              Доступные типы встреч
            </h2>
            {isLoading ? (
              <p
                className="rounded-2xl border border-border p-5 text-sm text-muted-foreground"
                role="status"
              >
                Загружаем типы встреч…
              </p>
            ) : loadError ? (
              <p
                className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive"
                role="alert"
              >
                {loadError}
              </p>
            ) : meetingTypes.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                Пока нет доступных типов встреч. Загляните позже.
              </p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {meetingTypes.map((meetingType) => (
                  <li
                    className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm"
                    key={meetingType.id}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="font-semibold">{meetingType.name}</h3>
                      <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                        {meetingType.durationMinutes} мин
                      </span>
                    </div>
                    <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
                      {meetingType.description || "Дополнительное описание не указано."}
                    </p>
                    <a
                      className={`${buttonVariants({ variant: "outline" })} mt-5 w-full sm:w-auto`}
                      href={`/booking?meetingTypeId=${encodeURIComponent(meetingType.id)}`}
                    >
                      Выбрать {meetingType.name}
                      <ArrowUpRight aria-hidden="true" size={16} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {selectedMeetingType ? (
            <section aria-labelledby="availability-heading" className="mt-10">
              <div className="mb-5">
                <h2 className="text-xl font-semibold" id="availability-heading">
                  Доступные слоты
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {selectedMeetingType.durationMinutes} минут · Пн–Пт, 09:00–17:00 ·{" "}
                  {availability?.timeZone ?? "Europe/Moscow"}
                </p>
              </div>
              {isAvailabilityLoading ? (
                <p
                  className="rounded-2xl border border-border p-5 text-sm text-muted-foreground"
                  role="status"
                >
                  Загружаем свободные слоты…
                </p>
              ) : availabilityError ? (
                <p
                  className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive"
                  role="alert"
                >
                  {availabilityError}
                </p>
              ) : availability ? (
                availability.dates.some((date) => date.slots.length > 0) ? (
                  <ul className="space-y-3">
                    {availability.dates.map((date) => (
                      <li className="rounded-2xl border border-border bg-card p-5" key={date.date}>
                        <h3 className="mb-3 font-medium capitalize">
                          {formatAvailabilityDate(date.date)}
                        </h3>
                        {date.slots.length > 0 ? (
                          <ul className="flex flex-wrap gap-2">
                            {date.slots.map((slot) => (
                              <li className="rounded-xl" key={slot.startsAt}>
                                <button
                                  aria-pressed={selectedSlot?.startsAt === slot.startsAt}
                                  className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                                    selectedSlot?.startsAt === slot.startsAt
                                      ? "bg-primary text-primary-foreground"
                                      : "bg-primary/10 text-primary hover:bg-primary/20"
                                  }`}
                                  onClick={() => {
                                    setSelectedSlot(slot);
                                    setIsBookingFormVisible(true);
                                    setBookingError("");
                                    setBookingFieldErrors({});
                                  }}
                                  type="button"
                                >
                                  {formatSlotTime(slot.startsAt)} — {formatSlotTime(slot.endsAt)}
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            Нет свободных слотов в этот день.
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                    На ближайшие 14 дней свободных слотов нет.
                  </p>
                )
              ) : null}
            </section>
          ) : null}

          {isBookingFormVisible && !confirmation ? (
            <form
              className="mt-8 space-y-5 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
              onSubmit={handleBookingSubmit}
            >
              <div>
                <h2 className="text-xl font-semibold">Данные для бронирования</h2>
                {selectedSlot ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {formatAvailabilityDate(selectedSlot.startsAt.slice(0, 10))},{" "}
                    {formatSlotTime(selectedSlot.startsAt)} — {formatSlotTime(selectedSlot.endsAt)}{" "}
                    · Europe/Moscow
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Выберите время из обновлённого списка слотов.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium" htmlFor="guest-name">
                  Имя
                </label>
                <input
                  aria-describedby={bookingFieldErrors?.name ? "guest-name-error" : undefined}
                  aria-invalid={Boolean(bookingFieldErrors?.name)}
                  autoComplete="name"
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  id="guest-name"
                  maxLength={30}
                  name="name"
                  onChange={(event) => {
                    setGuestName(event.target.value);
                    setBookingFieldErrors((current) => ({ ...current, name: undefined }));
                    setBookingError("");
                  }}
                  required
                  type="text"
                  value={guestName}
                />
                <FieldError error={bookingFieldErrors?.name} id="guest-name-error" />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium" htmlFor="guest-email">
                  Email
                </label>
                <input
                  aria-describedby={bookingFieldErrors?.email ? "guest-email-error" : undefined}
                  aria-invalid={Boolean(bookingFieldErrors?.email)}
                  autoComplete="email"
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                  id="guest-email"
                  maxLength={50}
                  name="email"
                  onChange={(event) => {
                    setGuestEmail(event.target.value);
                    setBookingFieldErrors((current) => ({ ...current, email: undefined }));
                    setBookingError("");
                  }}
                  required
                  type="email"
                  value={guestEmail}
                />
                <FieldError error={bookingFieldErrors?.email} id="guest-email-error" />
              </div>
              {bookingError ? (
                <p
                  className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                  role="alert"
                >
                  {bookingError}
                </p>
              ) : null}
              <button
                className={`${buttonVariants()} w-full`}
                disabled={isBooking || !selectedSlot}
                type="submit"
              >
                {isBooking ? "Бронируем…" : "Подтвердить запись"}
              </button>
            </form>
          ) : null}

          {confirmation ? (
            <section
              aria-labelledby="booking-confirmation-heading"
              className="mt-8 rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8"
              role="status"
            >
              <h2 className="text-xl font-semibold" id="booking-confirmation-heading">
                Запись подтверждена
              </h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Тип встречи</dt>
                  <dd className="mt-1 font-medium">{confirmation.meetingTypeName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Время</dt>
                  <dd className="mt-1 font-medium">
                    {formatAvailabilityDate(confirmation.startsAt.slice(0, 10))},{" "}
                    {formatSlotTime(confirmation.startsAt)} — {formatSlotTime(confirmation.endsAt)}{" "}
                    · Europe/Moscow
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Гость</dt>
                  <dd className="mt-1 font-medium">{confirmation.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="mt-1 font-medium">{confirmation.email}</dd>
                </div>
              </dl>
            </section>
          ) : null}

          <div className="mt-8">
            <a className={`${buttonVariants({ variant: "outline" })}`} href="/">
              <ArrowLeft aria-hidden="true" size={16} />
              На главную
            </a>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}

function formatAvailabilityDate(date: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Moscow",
  }).format(new Date(`${date}T12:00:00+03:00`));
}

function formatSlotTime(dateTime: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  }).format(new Date(dateTime));
}

function formatMoscowDateTime(dateTime: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  }).format(new Date(dateTime));
}

export default App;
