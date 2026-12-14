export const tg = window.Telegram.WebApp;

/** Проверка, открыто ли приложение внутри Telegram. */
export const inTelegram = tg.initData !== '';

/** Лёгкий тактильный отклик (вне Telegram — ничего не делает). */
export function hapticImpact(
  style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft' = 'light',
): void {
  if (!inTelegram) return;
  try {
    tg.HapticFeedback?.impactOccurred(style);
  } catch {
    // Ignore when HapticFeedback is unavailable.
  }
}

/** Уведомление тактильным откликом (вне Telegram — ничего не делает). */
export function hapticNotification(
  type: 'error' | 'success' | 'warning',
): void {
  if (!inTelegram) return;
  try {
    tg.HapticFeedback?.notificationOccurred(type);
  } catch {
    // Ignore when HapticFeedback is unavailable.
  }
}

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