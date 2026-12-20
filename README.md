# Room Assets

Полнофункциональный стек: React + TypeScript + Vite (frontend), Fastify + Prisma + PostgreSQL (backend), NGINX и Scalar для документации API.

## Запуск локально

Нужен Docker Desktop.

```powershell
Copy-Item .env.example .env
docker compose -f compose.base.yaml -f compose.dev.yaml --env-file .env up --build -d
```

Адреса:

- Приложение: http://localhost/
- Health: http://localhost/api/health
- Пользователи: http://localhost/api/users
- Аудитории (CRUD): http://localhost/api/rooms
- Бронирования (CRUD): http://localhost/api/bookings
- Настройки: http://localhost/api/settings
- Профиль: http://localhost/api/profile
- OpenAPI: http://localhost/openapi.json
- Документация API: http://localhost/docs/

Остановка:

```powershell
docker compose -f compose.base.yaml -f compose.dev.yaml --env-file .env down
```

Данные Postgres хранятся в volume `db_data` и не удаляются при `down` (только при `down -v`).

## Возможности интерфейса

- **Каталог аудиторий** — список из БД, просмотр, создание, редактирование и удаление.
- **Управление бронированием** — список с фильтрами по статусу и аудитории, просмотр, создание, редактирование и удаление. Сервер проверяет существование аудитории и пересечение активных броней.
- **Настройки** — редактирование названия приложения, рабочего времени, максимальной длительности брони и email для уведомлений; значения хранятся в Postgres.
- **Уведомления** (колокольчик) — ближайшие подтверждённые бронирования.
- **Профиль** (аватар) — чтение и обновление имени, email и URL аватара; после сохранения инициалы в шапке обновляются.

## Режим моков

В dev по умолчанию включены реальные данные из API: `frontend/.env.development` содержит `VITE_USE_MOCKS=false`. Если поставить `true`, фронтенд будет брать данные из встроенных MSW-моков (`frontend/src/mocks`), а не из backend.

## Тесты

```powershell
# backend: исходные тесты + CRUD аудиторий, бронирований и настроек
cd backend; npm test

# frontend unit-тесты
cd frontend; npm test

# UI E2E (поднимает preview локально)
cd frontend; npm run test:e2e

# E2E на поднятом compose-стеке
cd frontend; npm run test:e2e:stack
```
