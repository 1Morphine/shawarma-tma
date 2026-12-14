import { Link, useParams } from 'react-router';
import BackHeader from '../components/BackHeader';
import { useBackButton } from '../components/useBackButton';

export default function OrderDetailPage() {
  useBackButton();
  const { id } = useParams();

  return (
    <div className="page">
      <BackHeader title={`Заказ #${id ?? ''}`} />
      <div className="state-box">
        <p className="state-hint">Детали заказа будут доступны после оформления заказов.</p>
        <Link to="/orders" className="btn-secondary">
          К списку заказов
        </Link>
      </div>
    </div>
  );
}
