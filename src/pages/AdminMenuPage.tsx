import { useCallback, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  createCategory,
  createMenuItem,
  fetchMenu,
  updateCategory,
  updateMenuItem,
} from '../api';
import BackHeader from '../components/BackHeader';
import { ErrorState, LoadingState } from '../components/StateView';
import { useBackButton } from '../components/useBackButton';
import { useMenu } from '../context/menuStore';
import { usePolling } from '../hooks/usePolling';
import { hapticNotification, showAlert } from '../telegram';
import type { Category, Me, MenuItem } from '../types';

const fetchAdminMenu = () => fetchMenu(true);

function CategoryEditorRow({
  category,
  onSaved,
}: {
  category: Category;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(category.name);
  const [sort, setSort] = useState(String(category.sort));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const sortNum = Number(sort);
    if (!trimmed) {
      showAlert('Укажите название категории');
      return;
    }
    if (!Number.isInteger(sortNum)) {
      showAlert('Порядок должен быть целым числом');
      return;
    }

    setSaving(true);
    try {
      await updateCategory(category.id, { name: trimmed, sort: sortNum });
      await onSaved();
      hapticNotification('success');
    } catch (err: unknown) {
      hapticNotification('error');
      showAlert(err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHidden = async () => {
    setSaving(true);
    try {
      await updateCategory(category.id, { isHidden: !category.isHidden });
      await onSaved();
      hapticNotification('success');
    } catch (err: unknown) {
      hapticNotification('error');
      showAlert(err instanceof Error ? err.message : 'Ошибка обновления');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className={`admin-edit-card ${category.isHidden ? 'admin-edit-hidden' : ''}`}
      onSubmit={handleSave}
    >
      <div className="admin-edit-row">
        <input
          type="text"
          className="field-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Название категории"
          aria-label="Название категории"
        />
        <input
          type="number"
          className="field-input admin-sort-input"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          placeholder="Сорт."
          aria-label="Порядок сортировки"
        />
      </div>
      <div className="admin-edit-actions">
        <button type="submit" className="btn-secondary" disabled={saving}>
          Сохранить
        </button>
        <button
          type="button"
          className="btn-outline-sm"
          disabled={saving}
          onClick={handleToggleHidden}
        >
          {category.isHidden ? 'Показать' : 'Скрыть'}
        </button>
      </div>
    </form>
  );
}

function MenuItemEditorRow({
  item,
  categories,
  onSaved,
}: {
  item: MenuItem;
  categories: Category[];
  onSaved: () => Promise<void>;
}) {
  const [categoryId, setCategoryId] = useState(String(item.categoryId));
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(String(item.price));
  const [description, setDescription] = useState(item.description);
  const [photoUrl, setPhotoUrl] = useState(item.photoUrl ?? '');
  const [sort, setSort] = useState(String(item.sort));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const priceNum = Number(price);
    const sortNum = Number(sort);
    const catId = Number(categoryId);

    if (!trimmedName) {
      showAlert('Укажите название блюда');
      return;
    }
    if (!Number.isInteger(priceNum) || priceNum < 0) {
      showAlert('Цена должна быть целым неотрицательным числом');
      return;
    }
    if (!Number.isInteger(sortNum)) {
      showAlert('Порядок должен быть целым числом');
      return;
    }

    setSaving(true);
    try {
      await updateMenuItem(item.id, {
        categoryId: catId,
        name: trimmedName,
        price: priceNum,
        description: description.trim(),
        photoUrl: photoUrl.trim() || null,
        sort: sortNum,
      });
      await onSaved();
      hapticNotification('success');
    } catch (err: unknown) {
      hapticNotification('error');
      showAlert(err instanceof Error ? err.message : 'Ошибка сохранения блюда');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async () => {
    setSaving(true);
    try {
      await updateMenuItem(item.id, { isAvailable: !item.isAvailable });
      await onSaved();
      hapticNotification('success');
    } catch (err: unknown) {
      hapticNotification('error');
      showAlert(err instanceof Error ? err.message : 'Ошибка обновления');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHidden = async () => {
    setSaving(true);
    try {
      await updateMenuItem(item.id, { isHidden: !item.isHidden });
      await onSaved();
      hapticNotification('success');
    } catch (err: unknown) {
      hapticNotification('error');
      showAlert(err instanceof Error ? err.message : 'Ошибка обновления');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className={`admin-edit-card ${item.isHidden ? 'admin-edit-hidden' : ''}`}
      onSubmit={handleSave}
    >
      <div className="admin-edit-grid">
        <label className="field">
          <span className="field-label">Название</span>
          <input
            type="text"
            className="field-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Категория</span>
          <select
            className="field-input"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.isHidden ? ' (скрыта)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="admin-edit-grid">
        <label className="field">
          <span className="field-label">Цена (руб.)</span>
          <input
            type="number"
            min={0}
            step={1}
            className="field-input"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Порядок</span>
          <input
            type="number"
            step={1}
            className="field-input"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          />
        </label>
      </div>

      <label className="field">
        <span className="field-label">Описание</span>
        <textarea
          className="field-input field-textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <label className="field">
        <span className="field-label">Фото (https://…)</span>
        <input
          type="url"
          className="field-input"
          value={photoUrl}
          onChange={(e) => setPhotoUrl(e.target.value)}
          placeholder="https://example.com/photo.jpg"
        />
      </label>

      <div className="admin-edit-actions">
        <button type="submit" className="btn-secondary" disabled={saving}>
          Сохранить
        </button>
        <button
          type="button"
          className="btn-outline-sm"
          disabled={saving}
          onClick={handleToggleAvailable}
        >
          {item.isAvailable ? 'В наличии ✓' : 'Закончилось'}
        </button>
        <button
          type="button"
          className={item.isHidden ? 'btn-outline-sm' : 'btn-danger-sm'}
          disabled={saving}
          onClick={handleToggleHidden}
        >
          {item.isHidden ? 'Показать' : 'Удалить'}
        </button>
      </div>
    </form>
  );
}

function AdminMenuEditor() {
  const { reload: reloadClientMenu } = useMenu();
  const {
    data: menu,
    loading,
    error,
    reload: loadAdminMenu,
  } = usePolling(fetchAdminMenu);

  // Новая категория
  const [newCatName, setNewCatName] = useState('');
  const [newCatSort, setNewCatSort] = useState('0');
  const [creatingCat, setCreatingCat] = useState(false);

  // Новое блюдо
  const [newItemCatId, setNewItemCatId] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemPhoto, setNewItemPhoto] = useState('');
  const [newItemSort, setNewItemSort] = useState('0');
  const [creatingItem, setCreatingItem] = useState(false);

  const handleSaved = useCallback(async () => {
    loadAdminMenu();
    reloadClientMenu();
  }, [loadAdminMenu, reloadClientMenu]);

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    const sortNum = Number(newCatSort);
    if (!trimmed) {
      showAlert('Укажите название категории');
      return;
    }
    if (!Number.isInteger(sortNum)) {
      showAlert('Порядок должен быть целым числом');
      return;
    }

    setCreatingCat(true);
    try {
      await createCategory({ name: trimmed, sort: sortNum });
      setNewCatName('');
      setNewCatSort('0');
      await handleSaved();
      hapticNotification('success');
    } catch (err: unknown) {
      hapticNotification('error');
      showAlert(err instanceof Error ? err.message : 'Не удалось создать категорию');
    } finally {
      setCreatingCat(false);
    }
  };

  const categories = menu?.categories ?? [];
  const items = menu?.items ?? [];
  const effectiveNewItemCatId =
    newItemCatId || (categories[0] ? String(categories[0].id) : '');

  const handleCreateItem = async (e: FormEvent) => {
    e.preventDefault();
    const catId = Number(effectiveNewItemCatId);
    const trimmedName = newItemName.trim();
    const priceNum = Number(newItemPrice);
    const sortNum = Number(newItemSort);

    if (!Number.isInteger(catId) || catId <= 0) {
      showAlert('Выберите категорию');
      return;
    }
    if (!trimmedName) {
      showAlert('Укажите название блюда');
      return;
    }
    if (!Number.isInteger(priceNum) || priceNum < 0) {
      showAlert('Цена должна быть целым неотрицательным числом');
      return;
    }
    if (!Number.isInteger(sortNum)) {
      showAlert('Порядок должен быть целым числом');
      return;
    }

    setCreatingItem(true);
    try {
      await createMenuItem({
        categoryId: catId,
        name: trimmedName,
        price: priceNum,
        description: newItemDesc.trim(),
        photoUrl: newItemPhoto.trim() || null,
        sort: sortNum,
      });
      setNewItemName('');
      setNewItemPrice('');
      setNewItemDesc('');
      setNewItemPhoto('');
      setNewItemSort('0');
      await handleSaved();
      hapticNotification('success');
    } catch (err: unknown) {
      hapticNotification('error');
      showAlert(err instanceof Error ? err.message : 'Не удалось добавить блюдо');
    } finally {
      setCreatingItem(false);
    }
  };

  if (loading && !menu) {
    return (
      <div className="page">
        <BackHeader title="Управление меню" />
        <LoadingState label="Загружаем меню…" />
      </div>
    );
  }

  if (error && !menu) {
    return (
      <div className="page">
        <BackHeader title="Управление меню" />
        <ErrorState message={error} onRetry={loadAdminMenu} />
      </div>
    );
  }

  return (
    <div className="page">
      <BackHeader title="Управление меню" />

      <section className="admin-menu-section">
        <h3>Категории</h3>
        <form className="admin-edit-card" onSubmit={handleCreateCategory}>
          <div className="admin-edit-row">
            <input
              type="text"
              className="field-input"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Новая категория"
            />
            <input
              type="number"
              className="field-input admin-sort-input"
              value={newCatSort}
              onChange={(e) => setNewCatSort(e.target.value)}
              placeholder="Сорт."
            />
          </div>
          <button type="submit" className="btn-secondary" disabled={creatingCat}>
            {creatingCat ? 'Создаём…' : 'Добавить категорию'}
          </button>
        </form>

        <div className="admin-edit-list">
          {categories.map((category) => (
            <CategoryEditorRow
              key={`${category.id}-${category.name}-${category.sort}-${category.isHidden}`}
              category={category}
              onSaved={handleSaved}
            />
          ))}
        </div>
      </section>

      <section className="admin-menu-section">
        <h3>Новое блюдо</h3>
        {categories.length === 0 ? (
          <p className="state-hint">Сначала создайте хотя бы одну категорию.</p>
        ) : (
          <form className="admin-edit-card" onSubmit={handleCreateItem}>
            <div className="admin-edit-grid">
              <label className="field">
                <span className="field-label">Название</span>
                <input
                  type="text"
                  className="field-input"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Шаверма классическая"
                />
              </label>
              <label className="field">
                <span className="field-label">Категория</span>
                <select
                  className="field-input"
                  value={effectiveNewItemCatId}
                  onChange={(e) => setNewItemCatId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="admin-edit-grid">
              <label className="field">
                <span className="field-label">Цена (руб.)</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  className="field-input"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  placeholder="320"
                />
              </label>
              <label className="field">
                <span className="field-label">Порядок</span>
                <input
                  type="number"
                  step={1}
                  className="field-input"
                  value={newItemSort}
                  onChange={(e) => setNewItemSort(e.target.value)}
                />
              </label>
            </div>

            <label className="field">
              <span className="field-label">Описание</span>
              <textarea
                className="field-input field-textarea"
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                placeholder="Состав, вес…"
              />
            </label>

            <label className="field">
              <span className="field-label">Фото (https://…)</span>
              <input
                type="url"
                className="field-input"
                value={newItemPhoto}
                onChange={(e) => setNewItemPhoto(e.target.value)}
                placeholder="https://example.com/photo.jpg"
              />
            </label>

            <button type="submit" className="btn-secondary" disabled={creatingItem}>
              {creatingItem ? 'Добавляем…' : 'Добавить блюдо'}
            </button>
          </form>
        )}
      </section>

      <section className="admin-menu-section">
        <h3>Блюда ({items.length})</h3>
        <div className="admin-edit-list">
          {items.map((item) => (
            <MenuItemEditorRow
              key={`${item.id}-${item.categoryId}-${item.name}-${item.price}-${item.sort}-${item.isAvailable}-${item.isHidden}`}
              item={item}
              categories={categories}
              onSaved={handleSaved}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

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

  return <AdminMenuEditor />;
}
