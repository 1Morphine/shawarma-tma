import { useEffect } from 'react';
import { inTelegram, tg } from '../telegram';

interface BottomButtonProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
}

export default function BottomButton({
  text,
  onClick,
  disabled = false,
}: BottomButtonProps) {
  useEffect(() => {
    if (!inTelegram) return;

    tg.MainButton.setText(text);
    tg.MainButton.offClick(onClick);
    tg.MainButton.onClick(onClick);

    if (disabled) {
      tg.MainButton.disable();
    } else {
      tg.MainButton.enable();
    }

    tg.MainButton.show();

    return () => {
      tg.MainButton.offClick(onClick);
      tg.MainButton.hide();
    };
  }, [text, onClick, disabled]);

  if (inTelegram) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        position: 'fixed',
        left: 16,
        right: 16,
        bottom: 16,
        maxWidth: 688,
        margin: '0 auto',
        height: 48,
        border: 0,
        borderRadius: 12,
        background: 'var(--accent)',
        color: 'var(--accent-text)',
        font: '600 16px var(--sans)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {text}
    </button>
  );
}
