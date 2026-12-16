import { Link, useNavigate, useParams } from 'react-router';
import BackHeader from '../components/BackHeader';
import DishImage from '../components/DishImage';
import MainButton from '../components/MainButton';
import { ErrorState, LoadingState } from '../components/StateView';
import { useBackButton } from '../components/useBackButton';
import { useCart } from '../context/cartStore';
import { useMenu } from '../context/menuStore';

export default function ItemPage() {
  useBackButton();

  const { id } = useParams();
  const navigate = useNavigate();
  const { itemsById, loading, error, loaded, reload } = useMenu();
  const { getQty, increment, decrement, totalPrice } = useCart();

  if (loading && !loaded) {
    return (
      <div className="page">
        <BackHeader />
        <LoadingState label="Загружаем блюдо…" />
      </div>
    );
  }

  if (error && !loaded) {
    return (
      <div className="page">
        <BackHeader />
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  const item = itemsById.get(Number(id));

  if (!item) {
    return (
      <div className="page">
        <BackHeader />
        <div className="state-box">
          <p className="state-error">Блюдо не найдено</p>
          <Link to="/" className="btn-secondary">
            В меню
          </Link>
        </div>
      </div>
    );
  }

  const qty = getQty(item.id);

  return (
    <div className="page">
      <BackHeader />

      <div className={`item-detail ${item.isAvailable ? '' : 'dish-card-unavailable'}`.trim()}>
        <DishImage src={item.photoUrl} alt={item.name} className="item-detail-img" />

        <div className="item-detail-body">
          <div className="item-detail-top">
            <h1 className="item-detail-title">{item.name}</h1>
            <span className="item-detail-price">{item.price} руб.</span>
          </div>

          {item.description && (
            <div className="item-detail-desc-block">
              <span className="item-detail-desc-label">Состав</span>
              <p className="item-detail-desc">{item.description}</p>
            </div>
          )}

          <div className="item-detail-actions">
            {!item.isAvailable ? (
              <span className="badge-unavailable">Нет в наличии</span>
            ) : qty === 0 ? (
              <button
                type="button"
                className="btn-add"
                onClick={() => increment(item.id)}
              >
                Добавить за {item.price} руб.
              </button>
            ) : (
              <div className="stepper stepper-lg">
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label={`Уменьшить ${item.name}`}
                  onClick={() => decrement(item.id)}
                >
                  −
                </button>
                <span className="stepper-qty">{qty}</span>
                <button
                  type="button"
                  className="stepper-btn"
                  aria-label={`Увеличить ${item.name}`}
                  onClick={() => increment(item.id)}
                >
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {totalPrice > 0 && (
        <MainButton
          text={`Корзина · ${totalPrice} руб.`}
          onClick={() => navigate('/cart')}
        />
      )}
    </div>
  );
}
