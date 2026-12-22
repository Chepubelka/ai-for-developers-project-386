import type { PropsWithChildren } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, Clock3, Sparkles } from "lucide-react";

import { buttonVariants } from "./components/ui/button";

const weekdays = ["ПН", "ВТ", "СР", "ЧТ", "ПТ"];

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";

  return pathname === "/booking" ? <BookingPage /> : <HomePage />;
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
        </header>

        {children}

        <footer className="flex flex-col gap-2 border-t border-border py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Запись на звонок — без лишних шагов.</span>
          <span>Демо-интерфейс · онлайн-запись пока недоступна</span>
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
              Подробнее о записи
              <ArrowUpRight aria-hidden="true" size={16} />
            </a>
            <p
              className="inline-flex items-center gap-2 text-sm text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              <Clock3 aria-hidden="true" size={16} />
              Онлайн-запись пока недоступна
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
  return (
    <SiteFrame>
      <section className="flex flex-1 items-center py-16">
        <div className="mx-auto w-full max-w-3xl">
          <p className="mb-4 text-sm font-medium text-primary">Страница записи</p>
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl">
            Запись на звонок
          </h1>

          <div
            className="mt-8 inline-flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-medium text-foreground"
            role="status"
            aria-live="polite"
          >
            <Clock3 aria-hidden="true" className="text-primary" size={18} />
            Онлайн-запись пока недоступна
          </div>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
            Когда запись станет доступна, здесь можно будет выбрать тип встречи и подходящее время.
            Сейчас страница рассказывает о сервисе, но не создаёт реальные записи.
          </p>

          <div className="mt-8 grid gap-4 rounded-3xl border border-border bg-card p-6 sm:grid-cols-2 sm:p-8">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Доступное расписание</p>
              <p className="mt-2 text-lg font-semibold">Понедельник — пятница</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Рабочие часы</p>
              <p className="mt-2 text-lg font-semibold">09:00–17:00</p>
              <p className="mt-1 text-sm text-muted-foreground">Europe/Moscow</p>
            </div>
          </div>

          <a className={`${buttonVariants({ variant: "outline" })} mt-8`} href="/">
            <ArrowLeft aria-hidden="true" size={16} />
            На главную
          </a>
        </div>
      </section>
    </SiteFrame>
  );
}

export default App;
