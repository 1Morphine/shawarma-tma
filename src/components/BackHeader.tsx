import { useNavigate } from 'react-router';
import { inTelegram } from '../telegram';

export default function BackHeader({ title }: { title?: string }) {
  const navigate = useNavigate();

  if (inTelegram && !title) return null;

  return (
    <div className="back-header">
      {!inTelegram && (
        <button
          type="button"
          className="back-link"
          onClick={() => navigate(-1)}
        >
          ← Назад
        </button>
      )}
      {title && <h2 className="back-title">{title}</h2>}
    </div>
  );
}
