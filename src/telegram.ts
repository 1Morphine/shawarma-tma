export const tg = window.Telegram.WebApp;

/** Проверка, открыто ли приложение внутри Telegram. */
export const inTelegram = tg.initData !== '';

/** Данные пользователя для локальной разработки. */
export const devMock: {
  user: {
    id: number;
    first_name: string;
    username: string;
  } | null;
} = {
  user: null,
};

/** Формирует заголовок авторизации для API. */
export function authHeader(): string | null {
  if (inTelegram) {
    return `tma ${tg.initData}`;
  }

  if (import.meta.env.DEV && devMock.user) {
    return `mock ${encodeURIComponent(
      JSON.stringify(devMock.user)
    )}`;
  }

  return null;
}