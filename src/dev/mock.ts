import { devMock } from '../telegram';

const ROLE_KEY = 'dev_mock_role';

export function setupMock(): void {
  const params = new URLSearchParams(window.location.search);
  const paramMock = params.get('mock');
  const theme = params.get('theme');

  // Тестирование тёмной темы
  if (theme === 'dark') {
    const root = document.documentElement.style;

    root.setProperty('--tg-theme-bg-color', '#18191c');
    root.setProperty('--tg-theme-text-color', '#f2f2f5');
    root.setProperty('--tg-theme-hint-color', '#9a9fa8');
    root.setProperty('--tg-theme-secondary-bg-color', '#24262b');
    root.setProperty('--tg-theme-button-color', '#3390ec');
    root.setProperty('--tg-theme-button-text-color', '#ffffff');
  }

  // Отключение мока
  if (paramMock === 'off') {
    sessionStorage.removeItem(ROLE_KEY);
    devMock.user = null;

    console.info('[mock] выключен');
    return;
  }

  // Сохранение выбранной роли
  if (paramMock === 'client' || paramMock === 'admin') {
    sessionStorage.setItem(ROLE_KEY, paramMock);
  }

  const role = sessionStorage.getItem(ROLE_KEY);

  if (role === 'client') {
    devMock.user = {
      id: 111111,
      first_name: 'Клиент',
      username: 'mock_client',
    };

    console.info('[mock] активен режим клиента (id=111111)');
  } else if (role === 'admin') {
    devMock.user = {
      id: 999999,
      first_name: 'Оператор',
      username: 'mock_admin',
    };

    console.info('[mock] активен режим оператора (id=999999)');
  } else {
    devMock.user = null;
    console.info('[mock] не активен');
  }
}