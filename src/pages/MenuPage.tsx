import { Link, useNavigate } from 'react-router';
import DishImage from '../components/DishImage';
import MainButton from '../components/MainButton';
import { ErrorState, LoadingState } from '../components/StateView';
import { useCart } from '../context/cartStore';
import { useMenu } from '../context/menuStore';

export default function MenuPage() {
  const navigate = useNavigate();
  const { categories, items, loading, error, loaded, reload } = useMenu();
  const { getQty, increment, decrement, totalPrice } = useCart();

  if (loading && !loaded) {
    return <LoadingState label="Загружаем меню…" />;
  }

  if (error && !loaded) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  const itemsByCategory = new Map<number, typeof items>();
  for (const item of items) {
    const list = itemsByCategory.get(item.categoryId) ?? [];
    list.push(item);
    itemsByCategory.set(item.categoryId, list);
  }

  const visibleCategories = categories.filter(
    (cat) => (itemsByCategory.get(cat.id)?.length ?? 0) > 0,
  );

  return (
    <div className="page">
      {visibleCategories.length === 0 ? (
        <div className="state-box">
          <p className="state-hint">В меню пока нет блюд</p>
        </div>
      ) : (
        visibleCategories.map((category) => {
          const categoryItems = itemsByCategory.get(category.id) ?? [];
          return (
            <section key={category.id} className="menu-section">
              <h2 className="category-title">{category.name}</h2>
              <div className="menu-grid">
                {categoryItems.map((item) => {
                  const qty = getQty(item.id);
                  const available = item.isAvailable;

                  return (
                    <article
                      key={item.id}
                      className={`dish-card ${available ? '' : 'dish-card-unavailable'}`.trim()}
                    >
                      <Link to={`/item/${item.id}`} className="dish-link">
                        <DishImage src={item.photoUrl} alt={item.name} />
                        <div className="dish-body">
                          <div className="dish-header">
                            <h3 className="dish-name">{item.name}</h3>
                            <span className="dish-price">{item.price} руб.</span>
                          </div>
                          {item.description && (
                            <p className="dish-desc">{item.description}</p>
                          )}
                        </div>
                      </Link>

                      <div className="dish-actions">
                        {!available ? (
                          <span className="badge-unavailable">Нет в наличии</span>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            className="btn-add"
                            onClick={() => increment(item.id)}
                          >
                            Добавить
                          </button>
                        ) : (
                          <div className="stepper">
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
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {totalPrice > 0 && (
        <MainButton
          text={`Корзина · ${totalPrice} руб.`}
          onClick={() => navigate('/cart')}
        />
      )}
    </div>
  );
}
