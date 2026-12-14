# Shawarma TMA

Мини-приложение в Telegram под заказ шавермы. Фронтенд на React и Vite, API работает через Vercel Functions, данные хранятся в Neon.

Авторизация API проверяет Telegram init data; локально можно включить mock-авторизацию.

## Что внутри

* React 19
* TypeScript
* Vite
* ESLint
* CSS (светлая/темная тема и адаптив)

## Файлы

* `src/App.tsx` — главный экран, сейчас там просто заголовок «Шаверма».
* `src/main.tsx` — запуск приложения и подключение стилей.
* `src/index.css` — общие стили, переменные, темы, адаптив.
* `public/` — иконки, фавиконка и прочая статика.
* `index.html` — точка входа в HTML.
* `package.json` — зависимости и команды.
* `vite.config.ts` — конфиг Vite, подключен плагин React.
* `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` — настройки TS.
* `eslint.config.js` — правила линта.
* `.env.example` — шаблон переменных. Локальный `.env` в гит не улетает.
* `.gitignore` — игнор для зависимостей, билда, секретов и мусора редактора.

## Переменные окружения

Перед запуском интеграций нужно скопировать шаблон:

```bash
cp .env.example .env

```

* `BOT_TOKEN` — токен от бота для работы с Bot API.
* `ADMIN_IDS` — ID админов в телеге.
* `DATABASE_URL` — подключение к БД (заказы и остальное).
* `ALLOW_MOCK_AUTH=1` — тестовый вход на время разработки. На проде лучше выключить, чтобы не забыть.

## Как поднять локально

Понадобятся Node.js и npm.

1. Ставим пакеты:

```bash
npm install

```

2. Запускаем фронтенд вместе с Vercel Functions:

```bash
npx vercel dev

```

3. Переходим по ссылке из терминала.

## Скрипты

* `npm run dev` — локальный запуск.
* `npx vercel dev` — локальный запуск фронтенда и Vercel Functions.
* `npm run build` — проверка типов и сборка в `dist`.
* `npm run lint` — проверка кода через ESLint.
* `npm run preview` — посмотреть собранный `dist` локально.

