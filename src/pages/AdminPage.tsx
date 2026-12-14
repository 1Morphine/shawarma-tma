import { Link } from 'react-router';
import type { Me } from '../types';

export default function AdminPage({ me }: { me: Me | null }) {
  if (!me?.isAdmin) {
    return (
      <div className="page">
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
      <h2>Панель оператора</h2>
      <div className="admin-links">
        <Link to="/admin/menu" className="btn-secondary">
          Управление меню
        </Link>
      </div>
    </div>
  );
}
