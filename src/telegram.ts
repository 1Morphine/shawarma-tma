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

/** Показывает нативное предупреждение в Telegram или обычный alert вне его. */
export function showAlert(message: string): void {
  if (inTelegram) {
    try {
      tg.showAlert(message);
      return;
    } catch {
      // Fallback to window.alert if showAlert is unsupported.
    }
  }
  window.alert(message);
}

/** Проверяет, поддерживается ли указанная версия Telegram WebApp API. */
export function isTgVersionAtLeast(version: string): boolean {
  if (!inTelegram) return false;
  try {
    return tg.isVersionAtLeast(version);
  } catch {
    return false;
  }
}

/** Запрашивает разрешение боту писать пользователю в ЛС, если его ещё нет. */
export function ensureWriteAccess(): Promise<void> {
  if (!isTgVersionAtLeast('6.9')) {
    return Promise.resolve();
  }
  if (tg.initDataUnsafe.user?.allows_write_to_pm) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    try {
      tg.requestWriteAccess(() => resolve());
    } catch {
      resolve();
    }
  });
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