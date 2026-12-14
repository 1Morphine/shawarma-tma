import { Link } from 'react-router';

export default function OrdersPage() {
  return (
    <div className="page">
      <h2>Мои заказы</h2>
      <div className="state-box">
        <p className="state-hint">Заказов пока нет</p>
        <Link to="/" className="btn-secondary">
          Перейти в меню
        </Link>
      </div>
    </div>
  );
}
