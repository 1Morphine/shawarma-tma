# Шаверма — Telegram Mini App

Telegram Mini App для заказа шавермы с каталогом меню, корзиной, оформлением доставки или самовывоза и отслеживанием статуса заказа в реальном времени без перезагрузки страницы. Оператор получает живую ленту заказов с фильтрацией, пошаговой сменой статуса, уведомлениями клиенту через Telegram Bot API и редактором меню.

- Бот в Telegram: [t.me/ne_golodai_bot](https://t.me/ne_golodai_bot)
- Production-адрес: `https://shawarma-tma-bice.vercel.app`

## Стек

- **Frontend:** React 19, TypeScript, Vite, React Router 8, Telegram WebApp SDK
- **Backend:** Vercel Serverless Functions (`api/`), `@tma.js/init-data-node`
- **Database:** PostgreSQL (Neon, `@neondatabase/serverless`)

## Как запустить локально

Понадобятся Node.js (20+) и npm.

1. Установите зависимости:
   ```bash
   npm i
   ```
2. Привяжите проект к Vercel и подтяните переменные окружения:
   ```bash
   npx vercel link
   npx vercel env pull .env
   ```
3. При необходимости примените миграции (и сиды) базы данных:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
4. Запустите локальный сервер (фронтенд + API):
   ```bash
   npx vercel dev
   ```
5. Откройте в браузере в режиме мок-авторизации (`ALLOW_MOCK_AUTH=1` в `.env`):
   - Клиент: `http://localhost:3000/?mock=client`
   - Оператор: `http://localhost:3000/admin?mock=admin`
   - С мобильной консолью (только в dev): добавьте `&eruda` или `?eruda`

## Переменные окружения

| Переменная | Назначение | Окружения |
| --- | --- | --- |
| `BOT_TOKEN` | Токен Telegram-бота для проверки `initData` и отправки уведомлений | Production (Sensitive), Preview (Sensitive), Local `.env` |
| `ADMIN_IDS` | Список Telegram ID операторов через запятую | Production, Preview, Local `.env` |
| `DATABASE_URL` | Строка подключения к PostgreSQL (Neon) | Production, Preview, Development |
| `ALLOW_MOCK_AUTH` | Включает мок-вход (`1`) только на `localhost` в dev-режиме; на Vercel не задаётся | Только Local `.env` |

## Список API

- `GET /api/ping` — проверка доступности API и базы данных
- `GET /api/me` — текущий авторизованный пользователь (`id`, `firstName`, `isAdmin`)
- `GET /api/menu` — категории и блюда (с `?all=1` для оператора — включая скрытые)
- `GET /api/orders` — заказы текущего пользователя (или все / по фильтру `status` с `?scope=all` для оператора)
- `POST /api/orders` — оформление нового заказа с пересчётом цен на сервере
- `GET /api/orders/:id` — карточка заказа (чужой заказ → `404`)
- `PATCH /api/orders/:id` — смена статуса заказа оператором (с отправкой уведомления в Telegram и записью `notify_error`) или отмена клиентом из `new` в `cancelled`
- `POST /api/admin/categories` — создание категории (только оператор)
- `PATCH /api/admin/categories/:id` — редактирование / скрытие категории (только оператор)
- `POST /api/admin/items` — создание блюда с проверкой `https://` для фото (только оператор)
- `PATCH /api/admin/items/:id` — редактирование / наличие / скрытие блюда (только оператор)

## Реализованные бонусы

- Отмена заказа клиентом на экране заказа (доступна только в статусе «Новый», сервер проверяет владельца и переход `new` → `cancelled`).
- Условное подключение `eruda` по параметру `?eruda` только в dev-сборке (`import.meta.env.DEV`).
