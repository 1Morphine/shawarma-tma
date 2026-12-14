import { Link } from 'react-router';
import BackHeader from '../components/BackHeader';
import { useBackButton } from '../components/useBackButton';
import type { Me } from '../types';

export default function AdminMenuPage({ me }: { me: Me | null }) {
  useBackButton();

  if (!me?.isAdmin) {
    return (
      <div className="page">
        <BackHeader />
        <div className="state-box">
          <p className="state-error">Страница не найдена</p>
          <Link to="/" className="btn-secondary">
            На главную
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <BackHeader title="Управление меню" />
      <div className="state-box">
        <p className="state-hint">Редактор меню оператора будет подключён на следующем этапе.</p>
      </div>
    </div>
  );
}
