export function parseTheory(text) {
  const chapters = new Map();
  let section;
  for (const line of text.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (line.startsWith('# ')) {
      section = {intro:'',commands:[],recipe:''};
      chapters.set(line.slice(2), section);
    } else if (line.startsWith('> ')) {
      section.recipe = line.slice(2);
    } else if (line.includes(' § ')) {
      const [name, syntax, meaning] = line.split(' § ');
      section.commands.push({name, syntax, meaning});
    } else {
      section.intro = line;
    }
  }
  return chapters;
}

const steps = {
  'Первые запросы': [
    ['Все столбцы','Звёздочка показывает все поля, которые есть в выбранной таблице.','SELECT * FROM city;'],
    ['Один столбец','Вместо звёздочки вписываем city_name. Колонок стало меньше, а количество строк осталось прежним.','SELECT city_name FROM city;'],
    ['Два столбца','Названия полей через запятую. Результат показывает country_id слева, city_name справа.','SELECT country_id, city_name FROM city;']
  ],
  'Отбор и порядок': [
    ['Вся таблица','Смотрим номера и цены билетов. Пока условие отсутствует, видны все продажи.','SELECT ticket_id, price FROM ticket;'],
    ['Отбираем строки','WHERE проверяет цену каждой строки. Билеты за 10000 или дешевле не проходят условие.','SELECT ticket_id, price FROM ticket WHERE price > 10000;'],
    ['Сортируем и берём верх','После сортировки по убыванию LIMIT 2 оставляет два самых дорогих билета.','SELECT ticket_id, price FROM ticket WHERE price > 10000 ORDER BY price DESC, ticket_id LIMIT 2;']
  ],
  'Даты, NULL и вычисления': [
    ['Смотрим пропуски','В baggage_price увидим и ноль, и NULL. Это разные значения.','SELECT ticket_id, baggage_price FROM ticket;'],
    ['Подставляем значение','Сравните исходный baggage_price и вычисленный shown_price. Для NULL подставили ноль.','SELECT ticket_id, baggage_price, COALESCE(baggage_price, 0) AS shown_price FROM ticket;'],
    ['Находим только пропуски','IS NULL оставляет незаполненные строки. Билет с нулевой ценой багажа не попадёт в список.','SELECT ticket_id FROM ticket WHERE baggage_price IS NULL;']
  ],
  'Текст и CASE': [
    ['Смотрим исходные типы','У брони есть номер и число.','SELECT booking_id, total_amount FROM booking;'],
    ['Собираем подпись','Преобразуем число в текст и добавляем валюту. Псевдоним задаёт имя колонки.','SELECT booking_id, total_amount::text || \' RUB\' AS label FROM booking;'],
    ['Добавляем категорию','CASE проверяет сумму каждой брони и подписывает её.','SELECT booking_id, total_amount, CASE WHEN total_amount >= 15000 THEN \'Крупная\' ELSE \'Обычная\' END AS booking_type FROM booking;']
  ],
  'Агрегаты и группы': [
    ['Отдельные продажи','В таблице несколько строк с одним flight_id.','SELECT flight_id, price FROM ticket ORDER BY flight_id;'],
    ['Одна строка на вылет','Группируем билеты по flight_id. COUNT(*) считает строки в каждой группе.','SELECT flight_id, COUNT(*) AS sold FROM ticket GROUP BY flight_id ORDER BY flight_id;'],
    ['Оставляем нужные группы','HAVING проверяет итог подсчёта. Тут остаются только вылеты с двумя и более продажами.','SELECT flight_id, COUNT(*) AS sold FROM ticket GROUP BY flight_id HAVING COUNT(*) >= 2 ORDER BY flight_id;']
  ],
  'JOIN: от двух таблиц к цепочке': [
    ['Билеты и их ключи','В ticket есть колонка passenger_id. Имени в этой таблице нет.','SELECT ticket_id, passenger_id FROM ticket;'],
    ['Пассажиры и их ключи','В passenger тот же passenger_id записан рядом с именем.','SELECT passenger_id, full_name FROM passenger;'],
    ['Связываем по совпадению','Номер билета берём из t, имя из p. ON связывает таблицы по номеру пассажира.','SELECT t.ticket_id, t.passenger_id, p.full_name FROM ticket t JOIN passenger p ON p.passenger_id = t.passenger_id ORDER BY t.ticket_id;']
  ],
  'LEFT, FULL и CROSS JOIN': [
    ['Только пары','У вылетов без билетов нет совпадения, обычный JOIN их убирает.','SELECT f.flight_id,t.ticket_id FROM flight f JOIN ticket t USING(flight_id) ORDER BY f.flight_id,t.ticket_id;'],
    ['Сохраняем весь левый список','LEFT JOIN возвращает также вылеты 104 и 105. Справа для них NULL.','SELECT f.flight_id,t.ticket_id FROM flight f LEFT JOIN ticket t USING(flight_id) ORDER BY f.flight_id,t.ticket_id;'],
    ['Оставляем строки без пары','Проверяем, у каких строк пустой ключ билета.','SELECT f.flight_id FROM flight f LEFT JOIN ticket t USING(flight_id) WHERE t.ticket_id IS NULL ORDER BY f.flight_id;']
  ],
  'Подзапросы и EXISTS': [
    ['Считаем отдельно','Сначала узнаём среднюю цену. Получится одно число.','SELECT AVG(price) AS average_price FROM ticket;'],
    ['Сравниваем с числом','Вставляем предыдущий SELECT в скобки и сравниваем с каждой ценой.','SELECT ticket_id,price FROM ticket WHERE price > (SELECT AVG(price) FROM ticket);']
  ],
  'INSERT, UPDATE, DELETE': [
    ['Проверяем условие','Выбираем билет для изменения. Запомните исходное значение услуги.','SELECT ticket_id,service_price FROM ticket WHERE ticket_id=1;'],
    ['Меняем и смотрим','UPDATE изменяет запись, RETURNING сразу показывает новый результат.','UPDATE ticket SET service_price=500 WHERE ticket_id=1 RETURNING ticket_id,service_price;']
  ],
  'Множества и CTE': [
    ['Первый список','У маршрутов есть аэропорты вылета. Некоторые встречаются несколько раз.','SELECT departure_airport_id AS airport_id FROM route;'],
    ['Складываем с повторами','UNION ALL дописывает к списку аэропорты прилёта.','SELECT departure_airport_id AS airport_id FROM route UNION ALL SELECT arrival_airport_id FROM route ORDER BY airport_id;'],
    ['Убираем повторы','UNION даёт по одной строке для каждого аэропорта.','SELECT departure_airport_id AS airport_id FROM route UNION SELECT arrival_airport_id FROM route ORDER BY airport_id;']
  ],
  'Оконные функции': [
    ['Сравните с группировкой','GROUP BY возвращает одну строку на вылет. Отдельных билетов уже не видно.','SELECT flight_id,AVG(price) AS mean_price FROM ticket GROUP BY flight_id ORDER BY flight_id;'],
    ['Оставляем каждый билет','Оконная функция показывает те же средние рядом с каждым билетом.','SELECT flight_id,ticket_id,price,AVG(price) OVER(PARTITION BY flight_id) AS mean_price FROM ticket ORDER BY flight_id,ticket_id;']
  ],
  'Таблицы, ключи и представления': [
    ['Создаём и читаем','В одном запуске создаём учебную таблицу, добавляем строку и смотрим результат.','CREATE TABLE demo_airline (id integer PRIMARY KEY, title text NOT NULL); INSERT INTO demo_airline VALUES (1, \'Учебные авиалинии\'); SELECT * FROM demo_airline;'],
    ['Проверяем ограничение','Пробуем добавить два объекта с одним ключом. PostgreSQL покажет, почему это нельзя сделать.','CREATE TABLE demo_airline (id integer PRIMARY KEY, title text NOT NULL); INSERT INTO demo_airline VALUES (1, \'Первая\'), (1, \'Вторая\');']
  ],
  'PL/pgSQL: переменные и ветвления': [
    ['Печатаем переменную','PostgreSQL подставляет n вместо знака % и отправляет текст в Messages.','DO $$ DECLARE n int := 6; BEGIN RAISE NOTICE \'Билетов: %\', n; END $$;'],
    ['Получаем значение из базы','Вместо готовой цифры кладём в n результат SELECT. IF выбирает одно из двух сообщений.','DO $$ DECLARE n int; BEGIN SELECT COUNT(*) INTO n FROM ticket; IF n > 3 THEN RAISE NOTICE \'Больше трёх: %\', n; ELSE RAISE NOTICE \'Три или меньше: %\', n; END IF; END $$;']
  ],
  'PL/pgSQL: циклы и массивы': [
    ['Три прохода','Переменная начинается с 1. После каждого сообщения прибавляется 1. При 4 условие ложно.','DO $$ DECLARE i int := 1; BEGIN WHILE i <= 3 LOOP RAISE NOTICE \'Проход %\', i; i := i + 1; END LOOP; END $$;'],
    ['Перебираем результат SELECT','Цикл получает очередную строку в переменную r и показывает её поля.','DO $$ DECLARE r record; BEGIN FOR r IN SELECT flight_id, status FROM flight ORDER BY flight_id LOOP RAISE NOTICE \'Вылет %: %\', r.flight_id, r.status; END LOOP; END $$;']
  ],
  'Проект: нотариальная контора': [
    ['Список действий','Каждая строка — действие нотариуса. Пока видно только ссылку на нотариуса.','SELECT act_id,notary_id FROM notarial_act;'],
    ['Подставляем имя','Находим соответствующего нотариуса и добавляем его имя.','SELECT a.act_id,a.notary_id,n.full_name FROM notarial_act a JOIN notary n USING(notary_id) ORDER BY a.act_id;']
  ],
  'Ближе к лабораторным': [
    ['Отдельный результат','Считаем выручку по маршрутам. На каждый маршрут с билетами приходится одна строка.','SELECT f.route_id,SUM(t.price) AS revenue FROM ticket t JOIN flight f USING(flight_id) GROUP BY f.route_id ORDER BY f.route_id;'],
    ['Добавляем название','Делаем из предыдущей выборки CTE и подключаем route, чтобы получить route_no.','WITH sales AS (SELECT f.route_id,SUM(t.price) AS revenue FROM ticket t JOIN flight f USING(flight_id) GROUP BY f.route_id) SELECT r.route_no,s.revenue FROM route r JOIN sales s USING(route_id) ORDER BY r.route_no;']
  ]
};

export function examples(chapter) {
  return steps[chapter.title] ?? [['Пример запроса',chapter.theory,chapter.example]];
}
export function quickVisual(title) {
  if (title === 'Первые запросы') return {
    caption:'SELECT city_name FROM city',
    columns:['city_id','country_id','city_name'],
    rows:[[1,1,'Новосибирск'],[2,1,'Москва'],[3,1,'Казань'],[4,2,'Алматы']],
    selectedColumn:2,
    note:'Выделен столбец, который попадёт в результат. Все четыре строки остаются.'
  };
  if (title === 'Отбор и порядок') return {
    caption:'WHERE price > 12000',
    columns:['ticket_id','price'],
    rows:[[1,12000],[2,18000],[3,8000],[4,16000]],
    selectedRows:[1,3],
    note:'Выделены строки, которые проходят условие. Билет ровно за 12000 не проходит: знак > означает «строго больше».'
  };
  if (title === 'JOIN: от двух таблиц к цепочке') return {
    caption:'t.passenger_id = p.passenger_id',
    columns:['Билет: ticket_id','Общий ключ: passenger_id','Пассажир: full_name'],
    rows:[[1,1,'Иванова Анна'],[2,2,'Петров Илья'],[3,3,'Сидорова Маша'],[4,1,'Иванова Анна']],
    selectedColumn:1,
    note:'Совпадающий номер связывает билет и пассажира. Иванова появляется дважды, потому что на неё оформлены два билета.'
  };
}
