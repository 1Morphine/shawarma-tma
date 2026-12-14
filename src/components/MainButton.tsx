import { useEffect, useRef } from 'react';
import { inTelegram, tg } from '../telegram';

export interface MainButtonProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Нативная нижняя кнопка Telegram (MainButton).
 * Вне Telegram рендерит обычную фиксированную кнопку для локальной разработки и тестов.
 */
export default function MainButton({
  text,
  onClick,
  disabled = false,
  loading = false,
}: MainButtonProps) {
  const cb = useRef(onClick);

  useEffect(() => {
    cb.current = onClick;
  }, [onClick]);

  useEffect(() => {
    if (!inTelegram) return;

    const mb = tg.MainButton;
    const handler = () => cb.current();
    mb.onClick(handler);

    return () => {
      mb.offClick(handler);
      mb.hide();
    };
  }, []);

  useEffect(() => {
    if (!inTelegram) return;

    tg.MainButton.setParams({
      text,
      is_visible: true,
      is_active: !disabled && !loading,
    });

    if (loading) {
      tg.MainButton.showProgress();
    } else {
      tg.MainButton.hideProgress();
    }
  }, [text, disabled, loading]);

  if (inTelegram) return null;

  return (
    <div className="main-btn-wrap">
      <button
        type="button"
        className="main-btn"
        onClick={onClick}
        disabled={disabled || loading}
      >
        {loading ? `${text}…` : text}
      </button>
    </div>
  );
}
