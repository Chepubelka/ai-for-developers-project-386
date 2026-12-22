# Календарь звонков


[![hexlet-check](https://github.com/Chepubelka/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/Chepubelka/ai-for-developers-project-386/actions)

## Описание проекта

«Запись на звонок» — упрощённый сервис бронирования времени по мотивам Cal.com. Владелец календаря один и задан заранее: он создаёт типы встреч с названием, описанием и длительностью и просматривает предстоящие записи. Гость без регистрации выбирает тип встречи, смотрит доступное время и записывается. Авторизации, личных кабинетов и интеграций с внешними календарями нет.

Запись доступна на ближайшие 14 календарных дней, начиная с завтрашнего дня. Часы работы владельца — с 09:00 до 17:00, часовой пояс — `Europe/Moscow`; предлагаемые начала встреч идут с шагом 30 минут. Длительность встречи определяется её типом. Нельзя бронировать пересекающиеся интервалы, в том числе для разных типов встреч и при одновременных запросах; новая встреча может начинаться ровно в момент окончания предыдущей.

Данные хранятся в памяти процесса: после перезапуска приложения записи сбрасываются.

Учебный проект Хекслета: https://ru.hexlet.io/programs/ai-for-developers
Как это должно работать: https://files.hexlet.app/a/2ipc5m

## Стек

- Frontend: React, TypeScript, Vite, Tailwind CSS и компоненты shadcn/ui.
- Контракт API: TypeSpec → OpenAPI 3.1 → типизированный TypeScript SDK (`@hey-api/openapi-ts`).
- Backend: Go, HTTP-сервер стандартной библиотеки, слои domain/application/ports/adapters.
- Инструменты и проверки: mise, hk, pitchfork, golangci-lint, Oxlint/Oxfmt, Vitest.

## Установка

Установите [mise](https://mise.jdx.dev/getting-started.html), затем выполните:

```bash
git clone https://github.com/Chepubelka/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise trust
mise install --locked
mise run install
```

## Использование

Запустить локальные backend и frontend:

```bash
mise run dev
```

Frontend: http://127.0.0.1:5173
Backend smoke endpoint: http://127.0.0.1:8080/health

Остановить фоновые процессы:

```bash
mise daemons stop
```

Сгенерировать OpenAPI и SDK после изменения TypeSpec-контракта:

```bash
mise run generate
```

Запустить все текущие проверки (линтеры, проверку типов, тесты, дымовую проверку и сборки):

```bash
mise run check
```

Git-хуки hk устанавливаются в текущем клоне командой `mise exec -- hk install --mise`.

На этом этапе API включает только проверку готовности. Логика создания типов встреч, доступности и бронирования пока не реализована.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
