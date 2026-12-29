import {step,mix,notice,ordered,readRows,filterRows,sortRows,link,linkFlight,updateOne,doBlock,variable,into,ifStep,each,sumRows} from './lessons.mjs';
const views='Представления';
const blocks='Блоки PL/pgSQL';
const loops='Циклы';
export const lab26=[
  readRows,filterRows,sortRows,
  mix('С чего начать','Практика · Список для регистрации',
  'Теперь убираем заготовку. Прочитай задачу и выдели четыре вещи. Что показать? Из какой таблицы? Кого оставить? Как расположить строки?',
  'Из passenger выведи full_name и passport_no только для категории «Студент» из поля category_name. Отсортируй по full_name по алфавиту.',
  `SELECT full_name, passport_no
FROM passenger
WHERE category_name = 'Студент'
ORDER BY full_name;`,
  'Начни с SELECT и двух полей через запятую. Укажи источник после FROM. В WHERE сравни категорию с текстом в одинарных кавычках. Последняя часть — ORDER BY.',
  'Столбец category_name используется для отбора. Его не обязательно показывать среди результатов.',{check:'order',labels:true,must:['ORDER BY']}),
  link,linkFlight,
  step(views,'Сохрани запрос под именем',
  'Представление — это запрос, к которому можно обращаться как к таблице. CREATE VIEW задаёт его имя, AS отделяет имя от запроса. Первой командой создаём представление из всех строк, второй читаем из него только нужные. Обе команды запускай вместе.',
  `CREATE VIEW v_prices AS
SELECT ticket_id, price FROM ticket;

SELECT * FROM v_prices WHERE price > 20000;`,
  'Звёздочка означает «все столбцы представления». Здесь только два поля. Условие во второй команде не меняет само представление.',
  'Сохрани все имена и категории в представлении v_people. Затем выведи из него только студентов.',
  `‹CREATE VIEW v_people AS›
SELECT full_name, category_name FROM passenger;

SELECT * FROM ‹v_people›
WHERE category_name = 'Студент';`,
  'Сначала дай запросу имя v_people. Во второй команде обратись к этому имени вместо исходной таблицы.',
  'В одном представлении можно оставить всех пассажиров, а для разных отчётов менять только внешний запрос.',
  {labels:true,probe:'SELECT * FROM v_people ORDER BY full_name',must:['VIEW']}),
  mix(views,'Практика · Список для диспетчера',
  'Пора собрать несколько команд. Представь, что диспетчеру каждый день нужно видеть номера билетов и время вылета. Связь между таблицами можно один раз сохранить в представлении.',
  'Создай v_departures с полями ticket_id и scheduled_departure по всем билетам. Последним запросом выведи оба поля из него по возрастанию ticket_id.',
  `CREATE VIEW v_departures AS
SELECT t.ticket_id, f.scheduled_departure
FROM ticket t
JOIN flight f ON f.flight_id = t.flight_id;

SELECT * FROM v_departures ORDER BY ticket_id;`,
  'Начни с SELECT и проверь связь ticket с flight. Оберни его в CREATE VIEW … AS. Заверши вторым SELECT из представления.',
  'Две команды разделены точкой с запятой. Первую можно использовать для разных выборок.',
  {labels:true,check:'order',probe:'SELECT * FROM v_departures ORDER BY ticket_id',must:['VIEW','ORDER BY']}),
  step(views,'Добавь вычисляемый столбец',
  'CREATE OR REPLACE VIEW меняет определение без удаления. Старые столбцы должны остаться в том же порядке с прежними именами и типами. Новые можно приписать справа. Полю, которое получается из выражения, дай имя через AS.',
  `CREATE VIEW v_cost AS SELECT ticket_id FROM ticket;
CREATE OR REPLACE VIEW v_cost AS
SELECT ticket_id, price - base_rate AS delta
FROM ticket;
SELECT * FROM v_cost WHERE delta < 0;`,
  'Отрицательное delta означает, что итоговая цена ниже базовой. Внешний запрос уже знает имя delta.',
  'Не удаляя v_price, добавь в конец цену с доплатой 200 под именем raised. Сохрани ticket_id и price.',
  `CREATE VIEW v_price AS SELECT ticket_id, price FROM ticket;
‹CREATE OR REPLACE VIEW v_price AS›
SELECT ticket_id, price, ‹price + 200 AS raised›
FROM ticket;
SELECT * FROM v_price;`,
  'Начало второй команды должно включать OR REPLACE. Выражение цены поставь после прежних полей.',
  'Обычный CREATE VIEW во второй строке привёл бы к ошибке «объект уже существует».',
  {labels:true,probe:'SELECT * FROM v_price ORDER BY ticket_id',must:['OR REPLACE']}),
  step(views,'Добавь строку в таблицу',
  'INSERT INTO перечисляет таблицу и поля, VALUES — значения в том же порядке. Идентификатор должен быть новым. DATE перед строкой указывает дату в формате год-месяц-день. RETURNING возвращает добавленные поля.',
  `INSERT INTO booking (booking_id, booking_date, total_amount)
VALUES (5000, DATE '2026-10-15', 1200)
RETURNING *;`,
  'В PostgreSQL дата содержит год, месяц и день. Здесь три поля и три значения.',
  'Добавь бронь 5001 от 16 октября 2026 на 900. Верни добавленную строку.',
  `INSERT INTO booking (booking_id, booking_date, total_amount)
‹VALUES (5001, DATE '2026-10-16', 900)›
RETURNING *;`,
  'После VALUES перечисли номер, дату и сумму через запятую в одних скобках.',
  'Если перепутать поля местами, PostgreSQL может отклонить строку или записать числа не туда.',
  {probe:'SELECT * FROM booking',must:['INSERT','RETURNING']}),
  step(views,'Защити границы представления',
  'Простое представление над одной таблицей часто позволяет добавлять и менять строки. Один WHERE только ограничивает видимость. WITH CHECK OPTION дополнительно запрещает записывать через представление строку, которая после изменения в него не попадёт.',
  `CREATE VIEW v_small AS
SELECT * FROM booking WHERE total_amount <= 1000
WITH CHECK OPTION;
INSERT INTO v_small VALUES (5002, CURRENT_DATE, 800)
RETURNING *;`,
  '800 проходит условие. При попытке внести 1500 база сообщила бы о нарушении условия представления. CURRENT_DATE означает сегодняшнюю дату.',
  'Сделай v_short только для маршрутов короче 200 минут. Запрети через него запись других маршрутов.',
  `CREATE VIEW v_short AS
SELECT * FROM route
WHERE ‹duration_min < 200›
‹WITH CHECK OPTION›;
SELECT * FROM v_short;`,
  'Запрет идёт после WHERE, до точки с запятой.',
  'Защита действует при записи через v_short. Напрямую таблица route может содержать длинные маршруты.',
  {must:['WITH CHECK OPTION'],check:`SELECT * FROM v_short;SELECT check_option FROM information_schema.views WHERE table_schema='public' AND table_name='v_short'`}),
  doBlock,variable,into,
  step(blocks,'Посчитай и подставь несколько значений',
  'Тип numeric(10,2) допускает десять цифр, две из них после точки. CONSTANT запрещает менять значение после объявления. В RAISE NOTICE каждой метке % соответствует одно значение после текста. Два процента %% печатают один знак процента.',
  `DO $$
DECLARE
  target CONSTANT numeric(10,2) := 500;
  actual numeric(10,2) := 450;
BEGIN
  RAISE NOTICE 'План % | Разница %', target, actual - target;
END;
$$;`,
  'Знак разницы важен. Если фактическая сумма меньше плановой, получится отрицательное число.',
  'Выведи «Мест 8 | Занято 25%». Посчитай процент как 100 умножить на число занятых мест и разделить на число мест.',
  `DO $$
DECLARE capacity integer := 8;
        used integer := 2;
BEGIN
  RAISE NOTICE 'Мест % | Занято %', ‹capacity, 100 * used / capacity› || '%';
END;
$$;`,
  'Первая подстановка — capacity. Затем выражение из трёх чисел. Оператор || допишет знак процента к числу.',
  'Здесь деление точное. Для дробного ответа в PostgreSQL используй 100.0 вместо 100.',notice),
  mix(blocks,'Практика · Отклонение от тарифа',
  'Один блок выполняет три действия. Сначала выдели переменную под сумму, затем прочитай строку, в конце покажи результат вычисления.',
  'Для билета 10071 прочитай price в переменную типа ticket.price%TYPE. Вычти 20000. Напечатай «Разница: 2000.00». Используй DO и запрос к ticket.',
  `DO $$
DECLARE v ticket.price%TYPE;
BEGIN
  SELECT price INTO v FROM ticket WHERE ticket_id = 10071;
  RAISE NOTICE 'Разница: %', v - 20000;
END;
$$;`,
  'В DECLARE задай переменную v. После BEGIN напиши SELECT price INTO v. В сообщении после запятой можно сразу вычислить разницу.',
  'Та же последовательность пригодится при сравнении с любым нормативом.',{...notice,must:['%TYPE','INTO','FROM ticket']}),
  sumRows,
  step(blocks,'Отдели вместимость от числа пассажиров',
  'Одно кресло в seat относится к самолёту. Талон в boarding относится к билету. Чтобы узнать вместимость вылета, иди от flight к seat по airplane_id. Чтобы узнать число зарегистрированных, иди от ticket к boarding по ticket_id. Если соединить оба списка сразу, можно посчитать одного пассажира несколько раз.',
  `SELECT COUNT(*) AS seats
FROM flight f
JOIN seat s ON s.airplane_id = f.airplane_id
WHERE f.flight_id = 26072501;`,
  'Это все 10 кресел борта. Свободные места тоже посчитаны.',
  'Подсчитай выданные талоны на вылет 26072501. Верни один столбец boarded.',
  `SELECT COUNT(*) AS boarded
FROM ticket t
JOIN boarding b ON ‹b.ticket_id = t.ticket_id›
WHERE ‹t.flight_id = 26072501›;`,
  'Номер рейса лежит в ticket. Талон и билет имеют общий ticket_id.',
  'На этом вылете два талона. Отношение 2 к 10 даст загрузку 20%.'),
  step(blocks,'Переведи долю в проценты',
  'Если разделить два целых числа, результат 2 / 10 окажется нулём. Для процентов начни с умножения на 100.0. В строке RAISE NOTICE один % подставляет значение, а два знака %% печатают сам символ процента.',
  `DO $$
DECLARE n integer := 3; capacity integer := 8;
BEGIN
  RAISE NOTICE 'Занято: %%%', ROUND(100.0 * n / capacity, 2);
END;
$$;`,
  'Первые два числа — занятые места и все места. В сообщении получится «Занято: 37.50%». Первый знак заменился числом, остальные два стали одним знаком процента.',
  'Покажи загрузку для 2 занятых мест из 10 в виде «Загрузка: 20.00%». Используй переменные и округление до сотых.',
  `DO $$
DECLARE n integer := 2; capacity integer := 10;
BEGIN
  RAISE NOTICE ‹'Загрузка: %%%'›, ‹ROUND(100.0 * n / capacity, 2)›;
END;
$$;`,
  'В строке понадобятся три знака % подряд. После запятой укажи вычисление внутри ROUND с точностью 2.',
  'Для сравнения с порогом оставляй точную долю. Округляй только при выводе.',{...notice,must:['ROUND','capacity@2','n@2']}),
  ifStep,
  mix(blocks,'Практика · Один билет или группа',
  'Сначала узнай размер группы через запрос. Потом уже внутри блока сравни число с порогом и выбери текст сообщения.',
  'Бронь 1001. Посчитай число билетов в переменную n. Если билетов больше одного, напечатай «Группа: 2», где 2 подставляется из n. Иначе выведи «Один билет».',
  `DO $$
DECLARE n integer;
BEGIN
  SELECT COUNT(*) INTO n FROM ticket WHERE booking_id=1001;
  IF n > 1 THEN
    RAISE NOTICE 'Группа: %', n;
  ELSE
    RAISE NOTICE 'Один билет';
  END IF;
END;
$$;`,
  'Скелет — DO, DECLARE, BEGIN и END. Внутри нужен SELECT COUNT(*) INTO n с условием для брони. После него IF … THEN … ELSE … END IF.',
  'Снаружи блока мы видим только одно сообщение. Если поменять номер брони на 1005, сработает вторая ветка.',{...notice,must:['COUNT','INTO','IF','ELSE']}),
  step(blocks,'Назначь значение через CASE',
  'Внутри PL/pgSQL можно выбрать действие через CASE. PostgreSQL проверяет условия WHEN сверху вниз. После первого совпадения выполняет THEN и выходит из выбора. У каждого присваивания есть своя точка с запятой. В конце ставят END CASE;.',
  `DO $$
DECLARE days integer := 40; fee integer;
BEGIN
  CASE
    WHEN days >= 50 THEN fee := 100;
    WHEN days >= 20 THEN fee := 200;
    ELSE fee := 300;
  END CASE;
  RAISE NOTICE '%', fee;
END;
$$;`,
  'Для 40 дней сработает вторая ветка. Для 60 — первая, хотя второе условие тоже верно.',
  'С 30 дней включительно цена 500, иначе 900. Напиши первую ветку, включая присваивание.',
  `DO $$
DECLARE days integer := 30; fee integer;
BEGIN
  CASE
    ‹WHEN days >= 30 THEN fee := 500;›
    ELSE fee := 900;
  END CASE;
  RAISE NOTICE '%', fee;
END;
$$;`,
  'Сравни days с 30 через >=. После THEN запиши сумму в fee.',
  'На границе ровно 30 дней должно получиться 500.',{...notice,must:['CASE','WHEN']}),
  updateOne,
  step(blocks,'Сохрани новую цену после изменения',
  'В процедурном блоке RETURNING price INTO v сразу помещает изменённую цену в переменную. После SET можно поменять несколько столбцов через запятую. В правых частях SET остаются прежние значения полей.',
  `DO $$
DECLARE v ticket.price%TYPE;
BEGIN
  UPDATE ticket SET price = price + 100
  WHERE ticket_id = 10051 RETURNING price INTO v;
  RAISE NOTICE 'Стало %', v;
END;
$$;`,
  'Вместо отдельного чтения обновлённой строки получаем значение прямо из UPDATE.',
  'Для билета 10051 установи service_price в 300 и увеличь price на 300. Помести новую цену в v.',
  `DO $$
DECLARE v ticket.price%TYPE;
BEGIN
  UPDATE ticket SET ‹service_price = 300, price = price + 300›
  WHERE ticket_id = 10051
  ‹RETURNING price INTO v›;
  RAISE NOTICE 'Стало %', v;
END;
$$;`,
  'Изменения перечисли через запятую. В конце команды укажи поле, которое нужно сохранить в v.',
  'В строке теперь есть и стоимость услуги, и пересчитанная общая цена.',
  {messages:true,probe:'SELECT ticket_id,service_price,price FROM ticket',must:['RETURNING','INTO','RAISE NOTICE']}),
  mix(blocks,'Практика · Доплата за срочность',
  'Соедини чтение, выбор и запись в одном блоке. Не забудь ограничить обновление одним билетом.',
  'Для билета 10071 прочитай days_before_flight. Если до вылета меньше 20 дней, поставь service_price 400, иначе 200. Не меняй price. Напечатай «Услуга: 400».',
  `DO $$
DECLARE d int; fee int;
BEGIN
  SELECT days_before_flight INTO d FROM ticket WHERE ticket_id=10071;
  IF d < 20 THEN fee := 400; ELSE fee := 200; END IF;
  UPDATE ticket SET service_price=fee WHERE ticket_id=10071;
  RAISE NOTICE 'Услуга: %', fee;
END;
$$;`,
  'Нужны две переменные. Сначала SELECT INTO, затем IF и присваивание. В конце UPDATE и RAISE NOTICE.',
  'Попробуй объяснить, что потребуется поменять в двух WHERE для другого билета.',
  {messages:true,probe:'SELECT ticket_id,service_price,price FROM ticket',must:['INTO','IF|CASE','RAISE NOTICE']}),
  each,
  step(loops,'Повторяй действие до порога',
  'WHILE проверяет условие перед каждым проходом. Внутри LOOP меняй переменную, от которой зависит остановка. Увеличить на 10% означает умножить на 1.10. ROUND(значение, 2) округляет до двух знаков после точки.',
  `DO $$
DECLARE x numeric := 100;
BEGIN
  WHILE x <= 115 LOOP
    x := ROUND(x * 1.10, 2);
    RAISE NOTICE '%', x;
  END LOOP;
END;
$$;`,
  'Увидишь 110.00 и 121.00. Последнее повышение уже перешагнуло порог, поэтому следующий проход не начнётся.',
  'Начни со 100. Увеличивай сумму на 20% до первого превышения 120. Напечатай каждое новое значение.',
  `DO $$
DECLARE x numeric := 100;
BEGIN
  WHILE ‹x <= 120› LOOP
    x := ‹ROUND(x * 1.20, 2)›;
    RAISE NOTICE '%', x;
  END LOOP;
END;
$$;`,
  'При равенстве 120 нужен ещё один проход. Для прибавки в 20% умножай на 1.20.',
  'После 120.00 появится 144.00. Запись x < 120 пропустила бы второй шаг.',notice),
  step(loops,'Отбери вылеты за целый месяц',
  'У scheduled_departure есть дата и время. Верхняя граница DATE означает полночь. Чтобы взять весь последний день месяца, оставь время до начала следующего месяца, строго меньше этой границы. AND требует, чтобы оба условия выполнялись одновременно.',
  `SELECT flight_id, scheduled_departure
FROM flight
WHERE scheduled_departure >= DATE '2026-07-01'
  AND scheduled_departure < DATE '2026-08-01'
ORDER BY scheduled_departure;`,
  'Вылет 31 июля в 23:59 подошёл бы. Вылет 1 августа в 00:00 уже относится к следующему месяцу.',
  'Выведи номера и время всех вылетов августа 2026 года по порядку дат. Заполни обе границы.',
  `SELECT flight_id, scheduled_departure
FROM flight
WHERE scheduled_departure ‹>= DATE '2026-08-01'›
  AND scheduled_departure ‹< DATE '2026-09-01'›
ORDER BY scheduled_departure;`,
  'Включи начало августа через >=. Конец задай через < и первое число сентября.',
  'Этот же отбор можно использовать внутри запроса FOR. Для отбора билетов по дате вылета нужно соединить билет с вылетом.',{check:'order'}),
  step(loops,'Обработай по одной строке',
  'Для нескольких строк вместо одиночного INTO используй FOR r IN … LOOP. Переменная r типа record хранит очередную строку. Имена её полей совпадают с именами в SELECT. ORDER BY здесь определяет порядок действий.',
  `DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT ticket_id, price FROM ticket
           ORDER BY price DESC, ticket_id LIMIT 2 LOOP
    RAISE NOTICE 'Билет %', r.ticket_id;
  END LOOP;
END;
$$;`,
  'LIMIT 2 берёт только первые две строки после сортировки.',
  'Печатаем цены двух самых дешёвых билетов, при равенстве сначала меньший номер. Дополни сортировку и имя поля.',
  `DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT ticket_id, price FROM ticket
           ORDER BY ‹price, ticket_id› LIMIT 2 LOOP
    RAISE NOTICE '%', ‹r.price›;
  END LOOP;
END;
$$;`,
  'Порядок по возрастанию используется без DESC. У цены укажи имя текущей строки перед точкой.',
  'Цикл получает поля всей строки, но ты решил вывести только цену.',notice),
  step(loops,'Пропусти строку или выйди из цикла',
  'NULL означает, что значение отсутствует. Проверяй его через IS NULL или IS NOT NULL. CONTINUE пропускает остаток текущего прохода. EXIT завершает весь цикл. К обоим можно добавить WHEN и условие.',
  `DO $$
DECLARE i integer;
BEGIN
  FOREACH i IN ARRAY ARRAY[1,2,3,4] LOOP
    CONTINUE WHEN i = 2;
    EXIT WHEN i = 4;
    RAISE NOTICE '%', i;
  END LOOP;
END;
$$;`,
  'Будут видны 1 и 3. На 2 мы перешли дальше, на 4 вышли до печати.',
  'Пропускай уже оплаченные услуги. Заверши цикл сразу после двух напечатанных номеров.',
  `DO $$
DECLARE r record; n int := 0;
BEGIN
  FOR r IN SELECT * FROM ticket ORDER BY ticket_id LOOP
    ‹CONTINUE WHEN r.service_price IS NOT NULL;›
    RAISE NOTICE '%', r.ticket_id;
    n := n + 1;
    ‹EXIT WHEN n = 2;›
  END LOOP;
END;
$$;`,
  'Проверь r.service_price через IS NOT NULL перед печатью. Для выхода проверяй счётчик n после прибавления.',
  'Счётчик увеличивается только у строк, прошедших проверку.',{...notice,must:['CONTINUE','EXIT','IS NOT NULL']}),
  mix(loops,'Практика · Предел доплат',
  'В длинном цикле сначала отбрасывают неподходящую строку. Сумму меняют только после реально выполненного действия. Когда лимит исчерпан, новые строки больше не нужны.',
  'Перебери билеты по ticket_id от меньшего к большему через FOR. Пропускай заполненный service_price через CONTINUE. Для остальных установи service_price 100, накапливай расход. Остановись через EXIT при расходе 200. Выведи одно сообщение «Потрачено: 200». Цену билета не меняй.',
  `DO $$
DECLARE r record; total integer := 0;
BEGIN
  FOR r IN SELECT ticket_id, service_price FROM ticket ORDER BY ticket_id LOOP
    CONTINUE WHEN r.service_price IS NOT NULL;
    UPDATE ticket SET service_price=100 WHERE ticket_id=r.ticket_id;
    total := total+100;
    EXIT WHEN total>=200;
  END LOOP;
  RAISE NOTICE 'Потрачено: %', total;
END;
$$;`,
  'Объяви r типа record и целый счётчик с нулём. Первой проверяй услугу. В UPDATE сравни ticket_id с r.ticket_id. После увеличения счётчика проверь лимит. Печать вынеси за END LOOP.',
  'При лимите в 200 обновились ровно два билета. Удаление WHERE из UPDATE изменило бы и посторонние строки.',{messages:true,must:['FOR','CONTINUE','EXIT','UPDATE','ORDER BY'],probe:'SELECT * FROM ticket',before:'UPDATE ticket SET service_price=50 WHERE ticket_id=10011;'}),
  step(loops,'Собери массив из запроса',
  'ARRAY_AGG собирает значения столбца в один массив. Тип integer[] означает список целых чисел. Сортировку элементов помещают внутрь скобок ARRAY_AGG. Если строк нет, получится NULL. COALESCE выбирает первое непустое значение, например пустой массив ARRAY[]::int[].',
  `SELECT ARRAY_AGG(ticket_id ORDER BY ticket_id) AS ids
FROM ticket WHERE booking_id = 1001;`,
  'Два номера вернутся вместе в одной ячейке. Два двоеточия :: обозначают приведение к типу.',
  'Сохрани номера билетов брони 1002 в массив ids по возрастанию. Цикл уже напечатает их.',
  `DO $$
DECLARE ids int[]; i int;
BEGIN
  SELECT ‹ARRAY_AGG(ticket_id ORDER BY ticket_id) INTO ids›
  FROM ticket WHERE booking_id = 1002;
  FOREACH i IN ARRAY ids LOOP
    RAISE NOTICE '%', i;
  END LOOP;
END;
$$;`,
  'Упорядочь ticket_id внутри ARRAY_AGG, затем отправь результат в ids через INTO.',
  'У тебя уже есть список ids, поэтому после IN ARRAY можно написать его имя.',{...notice,must:['ARRAY_AGG','FOREACH']}),
  mix(loops,'Практика · Итог по брони',
  'Сначала преврати список билетов в одно значение. Затем перебери его, сохраняя накопленный итог вне цикла. Два столбца можно прочитать сразу через SELECT a, b INTO x, y.',
  'Собери в массив номера билетов брони 1001. Через FOREACH читай price по каждому номеру и прибавляй к сумме. Выведи одно сообщение «Итого: 39600.00».',
  `DO $$
DECLARE ids int[]; i int; cost numeric; total numeric := 0;
BEGIN
  SELECT ARRAY_AGG(ticket_id) INTO ids FROM ticket WHERE booking_id=1001;
  FOREACH i IN ARRAY ids LOOP
    SELECT price INTO cost FROM ticket WHERE ticket_id=i;
    total := total + cost;
  END LOOP;
  RAISE NOTICE 'Итого: %', total;
END;
$$;`,
  'Объяви ids, i, cost и total. У total начальное значение 0. Помести печать после END LOOP, иначе увидишь промежуточные суммы.',
  'Последний шаг перед контролем. Мысленно добавь третью строку и объясни, почему алгоритм продолжит работать.',{...notice,must:['FOREACH','ARRAY_AGG','INTO']})
];
