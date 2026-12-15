CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL CHECK (color IN ('coral', 'pink', 'white', 'red', 'mix')),
  name_uk TEXT NOT NULL,
  name_en TEXT NOT NULL,
  about_uk TEXT NOT NULL,
  about_en TEXT NOT NULL,
  has_uk TEXT NOT NULL,
  has_en TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  price_large INTEGER NOT NULL CHECK (price_large > 0),
  stock INTEGER NOT NULL CONSTRAINT stock_left CHECK (stock >= 0),
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  way TEXT NOT NULL CHECK (way IN ('delivery', 'pickup')),
  date TEXT NOT NULL,
  slot INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  recipient TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  fee INTEGER NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'making', 'done', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS orders_date ON orders (date);

CREATE TABLE IF NOT EXISTS order_items (
  token TEXT NOT NULL REFERENCES orders(token),
  product_id INTEGER NOT NULL REFERENCES products(id),
  size TEXT NOT NULL CHECK (size IN ('normal', 'large')),
  qty INTEGER NOT NULL CHECK (qty > 0),
  price INTEGER NOT NULL,
  PRIMARY KEY (token, product_id, size)
);

-- How many orders one window already has. The check is what stops the ninth one.
CREATE TABLE IF NOT EXISTS slot_load (
  date TEXT NOT NULL,
  slot INTEGER NOT NULL,
  n INTEGER NOT NULL CONSTRAINT slot_full CHECK (n BETWEEN 0 AND 8),
  PRIMARY KEY (date, slot)
);

CREATE TABLE IF NOT EXISTS attempts (key TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS attempts_key ON attempts (key, at);

-- DEMO DATA: bouquets, prices and stock are made up.
INSERT OR IGNORE INTO products (id, slug, color, name_uk, name_en, about_uk, about_en, has_uk, has_en, price, price_large, stock) VALUES
  (1, 'poppies', 'coral', 'Ісландські маки', 'Iceland poppies', 'Пелюстки тонкі, як папір, і щодня розкриваються трохи інакше. Бутони відкриються вже вдома.', 'Petals as thin as paper that open a little differently every day. The buds will bloom at your place.', 'Маки коралові|Маки білі', 'Coral poppies|White poppies', 890, 1390, 9),
  (2, 'ranunculus', 'pink', 'Ранункулюси', 'Ranunculus', 'Десятки шарів пелюсток у кожній квітці. Спочатку це маленька кулька, за два дні вже пишна троянда.', 'Dozens of petal layers in every flower. It starts as a small ball and two days later looks like a full rose.', 'Ранункулюси рожеві|Ранункулюси кремові', 'Pink ranunculus|Cream ranunculus', 980, 1590, 12),
  (3, 'pink-tulips', 'pink', 'Тюльпани «Колумбус»', 'Columbus tulips', 'Махрові рожеві тюльпани з білою облямівкою. У вазі ще підростуть на кілька сантиметрів.', 'Double pink tulips with a white edge. They keep growing a few centimetres in the vase.', 'Тюльпани махрові|Стрічка', 'Double tulips|Ribbon', 690, 1150, 15),
  (4, 'peonies', 'white', 'Білі півонії', 'White peonies', 'Великі, важкі й дуже запашні. Загорнуті в крафт, без зайвих прикрас.', 'Large, heavy and very fragrant. Wrapped in kraft paper with nothing extra.', 'Півонії білі|Крафтовий папір', 'White peonies|Kraft paper', 1450, 2350, 6),
  (5, 'sunflower', 'mix', 'Польовий із соняхом', 'Field bouquet with a sunflower', 'Один сонях і багато трав навколо. Гарно висихає, можна лишити на зиму.', 'One sunflower and plenty of greenery around it. It dries well, so you can keep it for the winter.', 'Сонях|Оливкова гілка|Статиця|Польові трави', 'Sunflower|Olive branch|Statice|Field grasses', 760, 1190, 10),
  (6, 'meadow', 'mix', 'Літній луг', 'Summer meadow', 'Жоржина посередині, навколо еустома й амарант. Яскравий, трохи скуйовджений.', 'A dahlia in the middle with lisianthus and amaranth around it. Bright and slightly tousled.', 'Жоржина|Еустома|Амарант|Целозія', 'Dahlia|Lisianthus|Amaranth|Celosia', 1120, 1790, 8),
  (7, 'carnations', 'pink', 'Ніжні гвоздики', 'Soft carnations', 'Гвоздики стоять у воді найдовше за всі наші квіти. З евкаліптом і гіпсофілою.', 'Carnations last in water longer than anything else we sell. With eucalyptus and gypsophila.', 'Гвоздики персикові|Евкаліпт|Гіпсофіла|Стрічка', 'Peach carnations|Eucalyptus|Gypsophila|Ribbon', 940, 1490, 11),
  (8, 'spring-mix', 'coral', 'Жменя весни', 'A handful of spring', 'Ніби щойно з грядки: тюльпани, мак і зелень, перев’язані мотузкою.', 'As if straight from the garden: tulips, a poppy and greenery tied with string.', 'Тюльпани персикові|Мак|Нарциси|Зелень', 'Peach tulips|Poppy|Daffodils|Greenery', 840, 1340, 7),
  (9, 'roses', 'red', 'Садові троянди', 'Garden roses', 'Червоні, жовті й коралові разом. Пахнуть так, як мають пахнути троянди.', 'Red, yellow and coral together. They smell the way roses should.', 'Троянди садові різних кольорів', 'Garden roses in several colours', 1280, 1990, 9),
  (10, 'eucalyptus', 'mix', 'Сухоцвіт', 'Dried flowers', 'Не потребує води й простоїть не один місяць. Тримайте подалі від сонця.', 'Needs no water and lasts for months. Keep it away from direct sun.', 'Евкаліпт|Протея|Краспедія|Декоративна цибуля', 'Eucalyptus|Protea|Craspedia|Allium', 790, 1250, 14),
  (11, 'gladiolus', 'coral', 'Гладіолуси й троянди', 'Gladioli and roses', 'Високий букет для високої вази. Гладіолуси розкриваються знизу догори.', 'A tall bouquet for a tall vase. Gladioli open from the bottom up.', 'Гладіолуси|Троянди коралові|Евкаліпт', 'Gladioli|Coral roses|Eucalyptus', 1190, 1850, 5),
  (12, 'white-tulips', 'white', 'Білі тюльпани', 'White tulips', 'Самі тюльпани й більше нічого. У блакитному папері.', 'Tulips and nothing else. In pale blue paper.', 'Тюльпани білі|Блакитний папір', 'White tulips|Pale blue paper', 720, 1180, 13),
  (13, 'dahlias', 'red', 'Жоржини', 'Dahlias', 'Бордові, руді й жовтогарячі. Найосінніший букет у крамниці.', 'Burgundy, rust and orange. The most autumnal bouquet in the shop.', 'Жоржини трьох відтінків', 'Dahlias in three shades', 990, 1560, 8);
