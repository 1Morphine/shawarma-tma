insert into categories (name, sort) values
  ('Шаверма', 1),
  ('Напитки', 2);

insert into menu_items
  (category_id, name, description, price, is_available, sort)
values
  (1, 'Классическая', 'Курица, овощи, соус', 290, true, 1),
  (1, 'Острая', 'Курица, перец, острый соус', 320, true, 2),
  (1, 'Сырная', 'Курица, сыр, чесночный соус', 340, false, 3),
  (1, 'Греческая', 'Свинина, овощи, соус', 350, true, 4),
  (2, 'Лимонад', 'Домашний лимонад', 120, true, 1),
  (2, 'Чай', 'Чёрный чай', 100, true, 2);
