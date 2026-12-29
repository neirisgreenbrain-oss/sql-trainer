import {step,mix,notice,readRows,filterRows,link,groups,sumRows,updateOne,variable,into,ifStep,doBlock} from './lessons.mjs';
const single='Функция с одним результатом';
const proc='Условия и изменение данных';
const list='Функция с таблицей';
const receipt='Процедура и чек';
const checkin='Регистрация пассажира';
export const lab27=[
  readRows,filterRows,
  step(single,'Начни с вычисления',
  'SELECT может считать даже без таблицы. В PostgreSQL деление двух целых отбрасывает дробную часть. Запиши 60.0 вместо 60, чтобы сохранить её. ROUND округляет. После :: пишется тип, в который нужно преобразовать ответ, например integer — целое число.',
  `SELECT 5 / 2 AS whole,
       5.0 / 2 AS fraction,
       ROUND(5.0 / 2)::integer AS rounded;`,
  'Получатся 2, 2.5 и 3. AS даёт имя колонке результата.',
  'Сколько километров проедет машина за час, если за 35 минут она проехала 37 км? Напиши только выражение для целой скорости в км/ч.',
  `SELECT ‹ROUND(37 * 60.0 / 35)::integer› AS speed;`,
  'Километры раздели на минуты и умножь на 60. Начни с умножения на 60.0. Округляй в самом конце.',
  'Ответ 63. Если сначала разделить целые 37 на 35, получится 1 и ответ станет 60.'),
  step(single,'Дай формуле имя',
  'Функция — вычисление, которое можно вызвать по имени. После CREATE FUNCTION идут имя и параметры в скобках. В каждом параметре сначала имя, потом тип. RETURNS задаёт тип ответа. LANGUAGE SQL означает, что тело написано на SQL. AS $$ … $$ отделяет тело от внешней команды.',
  `CREATE FUNCTION twice(x integer)
RETURNS integer
LANGUAGE SQL AS $$
  SELECT x * 2;
$$;

SELECT twice(7);`,
  'Первая команда запомнила правило. Вторая вызвала его с x = 7 и вывела 14. Без второго SELECT отдельного результата не видно.',
  'Закончи функцию plus_one. Она принимает целое число и прибавляет 1. Вызови её для 9.',
  `CREATE FUNCTION plus_one(x integer)
‹RETURNS integer›
LANGUAGE SQL AS $$
  SELECT ‹x + 1›;
$$;
SELECT ‹plus_one(9)›;`,
  'Тип результата совпадает с типом x. Внутри формулы используй x. Вызов — имя и значение в круглых скобках.',
  'При вызове с другим числом работает та же формула.',
  {must:['FUNCTION','plus_one'],probe:'SELECT plus_one(-2),plus_one(100)'}),
  step(single,'Подставь два аргумента',
  'Параметры перечисляются через запятую. Вызов передаёт значения в том же порядке. $1 — первое значение, $2 — второе. NULLIF(b,0) возвращает NULL, когда b равен нулю. Деление на NULL даст NULL вместо ошибки.',
  `CREATE FUNCTION ratio(a integer, b integer)
RETURNS numeric LANGUAGE SQL AS $$
  SELECT $1 * 1.0 / NULLIF($2, 0)
$$;
SELECT ratio(5, 2), ratio(5, 0);`,
  'Один вызов вернул дробь, второй — отсутствие значения. NULL не равен нулю.',
  'Функция делит сумму на количество мест. Защити её от нулевого количества и вызови для 300 рублей на 4 места.',
  `CREATE FUNCTION per_seat(amount numeric, seats integer)
RETURNS numeric LANGUAGE SQL AS $$
  SELECT amount / ‹NULLIF(seats, 0)›
$$;
SELECT ‹per_seat(300,4)›;`,
  'В знаменателе сравни seats с нулём через NULLIF. Вызов принимает сперва сумму.',
  '75 рублей на место. При нуле мест функция вернёт NULL.',
  {probe:'SELECT per_seat(10,0),per_seat(5,2)'}),
  step(single,'Вызови функцию для каждой строки',
  'Вместо готовых чисел можно передать столбцы. Тогда для каждой строки FROM функция будет вызвана со значениями именно этой строки. В списке SELECT рядом с результатом можно оставить исходные поля.',
  `CREATE FUNCTION plus_ten(m integer)
RETURNS integer LANGUAGE SQL AS $$ SELECT m + 10 $$;
SELECT route_no, duration_min, plus_ten(duration_min) AS later
FROM route;`,
  'Для каждого маршрута появился собственный результат. Таблица route при этом не менялась.',
  'Выведи номер маршрута и его расстояние туда и обратно под именем total_km. Вызови функцию с полем distance_km.',
  `CREATE FUNCTION both_ways(km integer)
RETURNS integer LANGUAGE SQL AS $$ SELECT km * 2 $$;
SELECT route_no, ‹both_ways(distance_km) AS total_km›
FROM route;`,
  'Используй запись имя_функции(имя_столбца) AS имя_результата.',
  'Функция применена к целому столбцу одним запросом.',{must:['both_ways\\s*\\(distance_km']}),
  mix(single,'Практика · Сколько часов в пути',
  'Здесь нужно целиком написать определение и показать вызов. Сначала проверь формулу на одном числе, потом передай ей столбец.',
  'Создай функцию hours_in_air(m integer) на SQL. Верни numeric — минуты, переведённые в часы и округлённые до двух знаков. Выведи route_no и результат hours_in_air(duration_min) под именем hours для всех маршрутов.',
  `CREATE FUNCTION hours_in_air(m integer)
RETURNS numeric LANGUAGE SQL AS $$
  SELECT ROUND(m / 60.0, 2)
$$;
SELECT route_no, hours_in_air(duration_min) AS hours FROM route;`,
  'Сначала CREATE FUNCTION с RETURNS, LANGUAGE SQL и AS $$ … $$. Округление до сотых — ROUND(число, 2). После закрывающей точки с запятой добавь отдельный SELECT.',
  'Проверь, что для 90 минут выводится 1.50.',{probe:'SELECT hours_in_air(97),hours_in_air(0)'}),
  doBlock,variable,into,ifStep,
  step(proc,'Верни результат из PL/pgSQL',
  'Функция на PL/pgSQL подходит, когда нужны переменные или ветвление. Внутри AS $$ … $$ помещается блок BEGIN … END; без DO. RETURNS в заголовке описывает тип. RETURN в теле отдаёт значение и сразу заканчивает работу этой функции.',
  `CREATE FUNCTION sign_of(n integer)
RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  IF n > 0 THEN RETURN 'Плюс'; END IF;
  RETURN 'Не плюс';
END;
$$;
SELECT sign_of(8), sign_of(0);`,
  'Если сработал первый RETURN, выполнение до второго уже не дойдёт.',
  'Продолжительность от 180 минут включительно пометь словом «Долго». Для остальных верни «Быстро».',
  `CREATE FUNCTION length_label(m integer)
RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  IF ‹m >= 180› THEN ‹RETURN 'Долго';› END IF;
  RETURN 'Быстро';
END;
$$;
SELECT length_label(180), length_label(90);`,
  'Для текста нужны одинарные кавычки. Напиши RETURN с точкой с запятой внутри IF.',
  'В отличие от NOTICE, полученный текст можно использовать как значение в другом запросе.',{probe:'SELECT length_label(178),length_label(190)'}),
  sumRows,
  mix(proc,'Практика · Есть ли билеты',
  'Теперь вместо готового числа возьми результат COUNT(*). Внутри PL/pgSQL тип bigint подойдёт для счётчика. Чтобы избежать неоднозначности, назови аргумент иначе, чем столбец.',
  'Создай has_sales(fid integer) на PL/pgSQL. Подсчитай билеты вылета через SELECT INTO. Верни text «Есть» при числе больше нуля, иначе «Нет». В конце покажи flight_id и вызов функции AS sold для каждого вылета.',
  `CREATE FUNCTION has_sales(fid integer)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE n bigint;
BEGIN
  SELECT COUNT(*) INTO n FROM ticket WHERE flight_id = fid;
  IF n > 0 THEN RETURN 'Есть'; END IF;
  RETURN 'Нет';
END;
$$;
SELECT flight_id, has_sales(flight_id) AS sold FROM flight;`,
  'Сначала посчитай строки ticket с flight_id = fid. Далее выбери один из двух текстов через IF. Вызываться функция будет из запроса к flight.',
  'Попробуй вслух заменить билеты событиями журнала, которые удовлетворяют ещё одному условию.',{must:['INTO','plpgsql'],probe:'SELECT has_sales(-1),has_sales(26070101)'}),
  updateOne,
  step(proc,'Измени данные функцией без результата',
  'Если задача состоит в изменении таблицы, можно создать функцию с RETURNS void. Её всё равно запускают через SELECT. Посмотреть эффект можно вторым запросом в том же запуске. $1 удобно использовать, когда столбец и аргумент имеют похожие имена.',
  `CREATE FUNCTION set_total(id integer)
RETURNS void LANGUAGE SQL AS $$
  UPDATE booking SET total_amount = 0 WHERE booking_id = $1
$$;
SELECT set_total(1001);
SELECT * FROM booking WHERE booking_id = 1001;`,
  'Первый результат пустой по смыслу. Во втором видна новая сумма.',
  'Функция add_fee должна увеличить total_amount на delta только у брони с номером id. Вызов уже задан.',
  `CREATE FUNCTION add_fee(id integer, delta numeric)
‹RETURNS void› LANGUAGE SQL AS $$
  UPDATE booking SET ‹total_amount = total_amount + delta›
  WHERE booking_id = id
$$;
SELECT add_fee(1002, 50);
SELECT total_amount FROM booking WHERE booking_id=1002;`,
  'Не присваивай delta напрямую. Прибавь её к существующему значению.',
  'Меняется ровно одна строка. Убедись, что в определении нет лишнего RETURN.',
  {probe:'SELECT add_fee(1003,12); SELECT * FROM booking'}),
  link,groups,
  step(list,'Верни набор строк',
  'RETURNS TABLE перечисляет имена и типы выходных столбцов в порядке их появления в SELECT. Такую функцию помещают после FROM. У поля из таблицы можно уточнить источник через точку. $1 указывает первый параметр, даже если его имя совпало с колонкой.',
  `CREATE FUNCTION routes_from(airport integer)
RETURNS TABLE(code varchar, mins integer)
LANGUAGE SQL AS $$
  SELECT r.route_no, r.duration_min FROM route r
  WHERE r.departure_airport_id = $1
$$;
SELECT * FROM routes_from(112);`,
  'У результата два поля code и mins. Их заголовки берутся из RETURNS TABLE. varchar — строковый тип.',
  'Функция возвращает номера и цены билетов одной брони. Дополни объявление результата и вызов для 1001.',
  `CREATE FUNCTION tickets_of(id integer)
RETURNS TABLE(‹ticket_id integer, price numeric›)
LANGUAGE SQL AS $$
  SELECT t.ticket_id, t.price FROM ticket t WHERE t.booking_id = $1
$$;
SELECT * FROM ‹tickets_of(1001)›;`,
  'Укажи имена с типами через запятую, сохраняя порядок. После FROM поставь имя функции и аргумент.',
  'Теперь результат можно соединять и фильтровать как обычную таблицу.',{probe:'SELECT * FROM tickets_of(1004)'}),
  step(list,'Не потеряй вечер последнего дня',
  'DATE — календарная дата, timestamp — дата со временем. В сравнении со временем DATE означает начало дня, 00:00. Чтобы включить весь последний день, задай верхнюю границу строго до следующего дня. К дате можно прибавить целое число суток. AND требует выполнения обоих условий.',
  `SELECT flight_id, scheduled_departure FROM flight
WHERE scheduled_departure >= DATE '2026-09-01'
  AND scheduled_departure < DATE '2026-09-30' + 1;`,
  'В таблице есть вылет в последнюю секунду 30 сентября. При <= DATE \'2026-09-30\' он пропал бы.',
  'Покажи все вылеты ноября 2026 года, включая ночь первого и вечер последнего дня.',
  `SELECT flight_id, scheduled_departure FROM flight
WHERE ‹scheduled_departure >= DATE '2026-11-01'›
  AND ‹scheduled_departure < DATE '2026-11-30' + 1›;`,
  'Сравни поле времени сначала с 1 ноября включительно, затем с 1 декабря строго.',
  'Оба граничных вылета на месте, а вылет 1 декабря не попал в отчёт.'),
  step(list,'Задай значения по умолчанию',
  'DEFAULT после типа задаёт значение на случай пропуска аргумента. Сначала идут обязательные параметры, потом необязательные. Запись имя => значение позволяет передавать их по имени и менять порядок. Пустые скобки означают вызов без аргументов.',
  `CREATE FUNCTION span_days(a date DEFAULT DATE '2026-01-01',
                          b date DEFAULT DATE '2026-01-03')
RETURNS integer LANGUAGE SQL AS $$ SELECT b - a + 1 $$;
SELECT span_days(), span_days(b => DATE '2026-01-10');`,
  'Получатся 3 и 10 суток. При втором вызове параметр a остался прежним.',
  'Поставь начальную дату 1 марта 2026 по умолчанию и вызови функцию по имени параметра для 10 апреля 2026.',
  `CREATE FUNCTION tomorrow(d date ‹DEFAULT DATE '2026-03-01'›)
RETURNS date LANGUAGE SQL AS $$ SELECT d + 1 $$;
SELECT tomorrow(), tomorrow(‹d => DATE '2026-04-10'›);`,
  'После DEFAULT идёт дата. В вызове укажи d, знак => и дату.',
  'Принимаются две даты результата — 2 марта и 11 апреля.',{must:['=>|:=']}),
  mix(list,'Практика · Список за период',
  'Соедини две идеи. Если аргументы пропущены, границы даёт сама функция. Если даты передали явно, используй их. Для сравнения времени с последней датой удобно прибавить к этой дате сутки и поставить строгий знак <.',
  'Создай SQL-функцию sold(a date, b date), обе даты по умолчанию — 15 августа 2026. Верни таблицу с одним столбцом ticket_id integer для билетов с sale_date от a до b включительно. Вызови сначала без параметров, затем по именам за июнь 2026.',
  `CREATE FUNCTION sold(a date DEFAULT DATE '2026-08-15',
                       b date DEFAULT DATE '2026-08-15')
RETURNS TABLE(ticket_id integer) LANGUAGE SQL AS $$
  SELECT t.ticket_id FROM ticket t
  WHERE t.sale_date >= a AND t.sale_date < b + 1
$$;
SELECT * FROM sold();
SELECT * FROM sold(a => DATE '2026-06-01', b => DATE '2026-06-30');`,
  'Внутри сделай простой SELECT по двум границам. Добавь заголовок с DEFAULT для каждого параметра и RETURNS TABLE. После тела функции нужны два отдельных SELECT из sold.',
  'Выбор периода повторяется в отчётах по вылетам. Не перепутай, какая дата нужна в каждой задаче — продажа билета или отправление самолёта.',
  {probe:"SELECT * FROM sold('2026-05-01','2026-05-20'); SELECT * FROM sold('2020-01-01','2020-02-01')",labels:true,must:['DEFAULT@2','a *(=>|:=)','b *(=>|:=)']}),
  step(list,'Посчитай полные годы',
  'AGE(поздняя_дата, ранняя_дата) учитывает месяцы и дни. EXTRACT(YEAR FROM интервал) забирает полные годы. CURRENT_DATE возвращает сегодняшнюю дату. Простая разница годов завысит возраст до дня рождения.',
  `SELECT EXTRACT(YEAR FROM AGE(
  DATE '2026-04-01', DATE '2006-04-02'
))::integer AS years;`,
  'Двадцатилетие наступит только завтра, поэтому ответ 19.',
  'Выведи имя и возраст каждого пассажира в полных годах на сегодня.',
  `SELECT full_name,
  EXTRACT(YEAR FROM ‹AGE(CURRENT_DATE, birth_date)›)::integer AS years
FROM passenger;`,
  'Первый аргумент AGE — поздняя дата, второй — дата рождения.',
  'Если этот запрос запустить через год, возраст пересчитается сам.'),
  mix(list,'Практика · Отчёт по одному аэропорту',
  'Объедини функцию с параметром по умолчанию, соединение двух таблиц и группировку. Проверь внутренний SELECT до оформления функции.',
  'Создай departures(ap integer DEFAULT 112) на SQL. Верни таблицу route_no varchar, trips bigint. Считай вылеты каждого маршрута из этого аэропорта. Включай только маршруты с вылетами. Вызови без аргументов и по имени ap для 131.',
  `CREATE FUNCTION departures(ap integer DEFAULT 112)
RETURNS TABLE(route_no varchar, trips bigint) LANGUAGE SQL AS $$
  SELECT r.route_no, COUNT(*)
  FROM route r JOIN flight f ON f.route_id=r.route_id
  WHERE r.departure_airport_id=ap GROUP BY r.route_no
$$;
SELECT * FROM departures();
SELECT * FROM departures(ap => 131);`,
  'Соедини route и flight по route_id. Отфильтруй departure_airport_id. Объедини по r.route_no. Оба вызова начинаются с SELECT * FROM.',
  'Теперь ты можешь написать табличный отчёт, где входные параметры влияют на состав строк.',{must:['=>|:='],probe:'SELECT * FROM departures(111)'}),

  step(receipt,'Вызови процедуру',
  'Процедура выполняет действие. После CREATE PROCEDURE перечисли параметры. IN принимает значение, OUT отдаёт значение наружу. Тип результата через RETURNS здесь не нужен. Запуск — CALL. При вызове из обычного SQL на месте OUT ставят NULL.',
  `CREATE PROCEDURE fee(IN price numeric, OUT amount numeric)
LANGUAGE plpgsql AS $$
BEGIN
  amount := price * 0.1;
END;
$$;
CALL fee(900, NULL);`,
  'В столбце amount появится 90. Это выходной параметр.',
  'Объяви выходной параметр answer типа integer. Вызови процедуру для 15.',
  `CREATE PROCEDURE plus_five(IN x integer, ‹OUT answer integer›)
LANGUAGE plpgsql AS $$
BEGIN
  answer := x + 5;
END;
$$;
‹CALL plus_five(15,NULL);›`,
  'Вторая позиция в скобках принадлежит OUT. Его значение установит тело процедуры.',
  'Если бы это была функция, мы написали бы SELECT. У процедуры есть CALL.',{probe:'CALL plus_five(-3,NULL)'}),
  step(receipt,'Верни ноль для пустой брони',
  'COALESCE смотрит на аргументы слева направо и возвращает первый, который не NULL. SUM по пустому набору даёт NULL. В чеке нужен ноль, поэтому передадим вторым аргументом 0.',
  `SELECT SUM(price) AS raw, COALESCE(SUM(price),0) AS total
FROM ticket WHERE booking_id=1020;`,
  'По этой брони нет билетов. Сравни два столбца результата.',
  'Вычисли сумму по указанной брони внутри процедуры с записью в OUT. Для пустой брони верни 0.',
  `CREATE PROCEDURE amount_for(IN id integer, OUT total numeric)
LANGUAGE plpgsql AS $$
BEGIN
  SELECT ‹COALESCE(SUM(price),0) INTO total›
  FROM ticket WHERE booking_id=id;
END;
$$;
CALL amount_for(1020,NULL);`,
  'Объедини SUM и COALESCE в одно выражение и помести его в total через INTO.',
  'Проверь, почему жёсткая запись total := 0 не подходит для брони с билетами.',{probe:'CALL amount_for(1001,NULL)'}),
  mix(receipt,'Практика · Скидка на бронь',
  'Запиши рассчитанную сумму в таблицу и в выходной параметр. Конструкция UPDATE … RETURNING total_amount INTO result позволяет получить новое значение без повторного чтения.',
  'Создай процедуру discount(IN id integer, OUT result numeric). Уменьши total_amount этой брони на 100, запиши новое значение в result. Вызови для 1001 и вторым запросом покажи booking_id, total_amount этой брони.',
  `CREATE PROCEDURE discount(IN id integer, OUT result numeric)
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE booking SET total_amount=total_amount-100
  WHERE booking_id=id RETURNING total_amount INTO result;
END;
$$;
CALL discount(1001,NULL);
SELECT booking_id,total_amount FROM booking WHERE booking_id=1001;`,
  'После BEGIN напиши UPDATE с WHERE. Значение OUT можно получить через RETURNING … INTO. Не забудь завершить блок, вызвать процедуру и прочитать бронь.',
  'Теперь у тебя есть и ответ CALL, и подтверждение, что данные действительно изменились.',{probe:'CALL discount(1002,NULL);SELECT * FROM booking'}),
  step(checkin,'Остановись, если талон уже есть',
  'EXISTS отвечает на вопрос «нашлась ли хотя бы одна строка?». Внутри пишут SELECT 1, потому что важен сам факт наличия записи. В процедуре присвой сообщение переменной OUT, затем сделай RETURN без значения. Команды ниже уже не выполнятся.',
  `SELECT EXISTS (
  SELECT 1 FROM boarding WHERE ticket_id = 10011
) AS issued;`,
  'true означает, что билет уже зарегистрирован. Второй талон ему не нужен.',
  'Допиши проверку повтора. Если талон найден, верни «Уже есть» и сразу выйди.',
  `CREATE PROCEDURE gate(IN id integer, OUT msg text)
LANGUAGE plpgsql AS $$
BEGIN
  IF ‹EXISTS (SELECT 1 FROM boarding WHERE ticket_id=id)› THEN
    msg := 'Уже есть';
    ‹RETURN;›
  END IF;
  msg := 'Можно';
END;
$$;
CALL gate(10011,NULL);
CALL gate(10191,NULL);`,
  'Условие проверяет boarding.ticket_id. Если пропустить RETURN, строка «Можно» перезапишет сообщение.',
  'Ранний выход помогает разнести несколько причин отказа по отдельным проверкам.',{probe:'CALL gate(10021,NULL)'}),
  step(checkin,'Прочитай сразу два поля',
  'После SELECT перечисли нужные столбцы, после INTO — переменные в том же порядке. Переменная FOUND автоматически показывает, нашёл ли предыдущий запрос строку. Проверяй её сразу, пока следующая команда не изменила значение.',
  `DO $$
DECLARE plane int; fid int;
BEGIN
  SELECT f.airplane_id, f.flight_id INTO plane, fid
  FROM flight f JOIN ticket t ON f.flight_id = t.flight_id
  WHERE t.ticket_id = 10011;
  IF FOUND THEN RAISE NOTICE 'Борт %', plane; END IF;
END;
$$;`,
  'Номер борта и номер вылета решают разные задачи. Борт определяет набор кресел, вылет — какие кресла уже заняты.',
  'Сохрани номер вылета и номер самолёта билета 10191. Если ничего не нашлось, сразу выйди.',
  `DO $$
DECLARE fid int; plane int;
BEGIN
  SELECT f.flight_id, f.airplane_id ‹INTO fid, plane›
  FROM flight f JOIN ticket t ON f.flight_id=t.flight_id
  WHERE t.ticket_id=10191;
  IF ‹NOT FOUND› THEN RETURN; END IF;
  RAISE NOTICE '% / %', fid, plane;
END;
$$;`,
  'Идём слева направо: flight_id попадает в fid, airplane_id в plane. Отсутствие результата — NOT FOUND.',
  'Для проверки отмены используй найденный flight_id и статус из history.status_name.',notice),
  step(checkin,'Исключи занятые кресла',
  'NOT EXISTS оставляет кресло, если внутренний запрос не нашёл для него талон на этом вылете. Внутренний запрос видит текущее кресло s из внешнего. Для порядка 2A перед 10A извлеки начальные цифры через substring и преврати их в число. LIMIT 1 берёт первую строку.',
  `SELECT seat_no,
  substring(seat_no FROM '^[0-9]+')::integer AS row_no
FROM seat WHERE airplane_id=3332
ORDER BY row_no, seat_no;`,
  'Значок ^ означает начало строки. [0-9]+ означает одну или несколько цифр подряд.',
  'У вылета 26072501 борт 3332. Найди первое свободное кресло экономкласса. Талон на том же месте другого вылета не мешает.',
  `SELECT s.seat_no FROM seat s
WHERE s.airplane_id=3332 AND s.fare_conditions='Эконом'
  AND NOT EXISTS (
    SELECT 1 FROM boarding b JOIN ticket t ON t.ticket_id=b.ticket_id
    WHERE ‹t.flight_id=26072501 AND b.seat_id=s.seat_id›
  )
ORDER BY substring(s.seat_no FROM '^[0-9]+')::int, s.seat_no
‹LIMIT 1›;`,
  'Проверяй одновременно flight_id билета и seat_id места. После сортировки оставь одну строку.',
  'Кресло 2A свободно. Один только номер самолёта ничего не говорит о занятости на конкретном рейсе.',{must:['NOT EXISTS']}),
  step(checkin,'Вычисли два разных номера',
  'MAX берёт наибольшее значение. Общий boarding_id считаем по всем талонам. Номер boarding_no начинается заново на каждом вылете. Если талонов ещё нет, подставь 0 вместо NULL и прибавь 1. В учебной процедуре LOCK TABLE boarding IN SHARE ROW EXCLUSIVE MODE перед проверками не даёт другому оформлению одновременно взять тот же номер.',
  `SELECT COALESCE(MAX(boarding_id), 0) + 1 AS next_id
FROM boarding;`,
  'Этот номер не зависит от вылета. Для порядкового номера на вылете потребуется фильтр.',
  'Вычисли следующий boarding_no на вылете 26072501. Верни столбец next_no.',
  `SELECT ‹COALESCE(MAX(b.boarding_no), 0) + 1› AS next_no
FROM boarding b JOIN ticket t ON t.ticket_id=b.ticket_id
WHERE ‹t.flight_id=26072501›;`,
  'Фильтр ограничивает только этот расчёт. Сначала COALESCE(MAX(...),0), потом + 1.',
  'Сейчас есть номера 1 и 2. Поэтому нужен номер 3.'),
  step(checkin,'Запиши строку и сформируй сообщение',
  'В INSERT INTO перечисли столбцы, в VALUES передай значения в том же порядке. LOCALTIMESTAMP даёт текущие дату и время. В функции format каждый %s заменяется аргументом. Здесь это именно %s, тогда как в RAISE NOTICE используют %.',
  `SELECT format('Талон № %s, место %s', 3, '2A') AS result;`,
  'Вместо двух меток появятся номер и место. В процедуре эту строку можно присвоить выходному параметру.',
  'Для учебной вставки уже выбраны билет и кресло. Дополни значения по порядку полей и верни номер талона с номером билета.',
  `INSERT INTO boarding
  (boarding_id, ticket_id, seat_id, boarding_no, registration_time)
VALUES (‹99, 10191, 333203, 1, LOCALTIMESTAMP›)
RETURNING boarding_id, ticket_id;`,
  'Нужны общий номер 99, билет 10191, кресло 333203, номер на вылете 1 и текущее время без кавычек.',
  'На защите эти числа будут взяты из переменных. В тренажёре после запуска база снова станет исходной.',
  {probe:'SELECT boarding_id,ticket_id,seat_id,boarding_no,registration_time IS NOT NULL FROM boarding'}),
  mix(checkin,'Практика · Допуск к регистрации',
  'Собери первую половину процедуры без готовой заготовки. На этом шаге оставь таблицу талонов в исходном виде.',
  'Создай can_board(IN id integer, OUT msg text). Для уже оформленного билета верни «Повтор». Если вылет отменён по записи history со статусом «Отменен», верни «Отмена». Иначе верни «Можно». Вызови по порядку для 10011, 10041, 10191.',
  `CREATE PROCEDURE can_board(IN id integer, OUT msg text)
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM boarding WHERE ticket_id=id) THEN
    msg := 'Повтор'; RETURN;
  END IF;
  IF EXISTS (
    SELECT 1 FROM ticket t JOIN history h ON h.flight_id=t.flight_id
    WHERE t.ticket_id=id AND h.status_name='Отменен'
  ) THEN msg := 'Отмена'; RETURN; END IF;
  msg := 'Можно';
END;
$$;
CALL can_board(10011,NULL);
CALL can_board(10041,NULL);
CALL can_board(10191,NULL);`,
  'Проверь два независимых EXISTS. Для второго свяжи билет и журнал по flight_id. После каждого отказа выйди через RETURN.',
  'На контрольной после допуска нужно ещё выбрать место и записать талон.',{probe:'CALL can_board(10042,NULL);CALL can_board(10031,NULL)'}),
  mix(checkin,'Практика · Подбери свободное место',
  'Номер борта берём из вылета. Из всех его кресел исключаем занятые на этом же вылете. До записи талона можно отдельно проверить эту часть обычным запросом.',
  'Создай функцию free_economy(fid integer) на SQL. Верни text — номер первого свободного места экономкласса на вылете fid по номеру ряда и букве. Если мест нет, верни NULL. Таблицы не меняй. Покажи два вызова в одной строке для 26072501 и 26110301.',
  `CREATE FUNCTION free_economy(fid integer)
RETURNS text LANGUAGE SQL AS $$
 SELECT s.seat_no::text FROM seat s
 JOIN flight f ON f.airplane_id=s.airplane_id
 WHERE f.flight_id=fid AND s.fare_conditions='Эконом'
 AND NOT EXISTS (
   SELECT 1 FROM boarding b JOIN ticket t ON t.ticket_id=b.ticket_id
   WHERE b.seat_id=s.seat_id AND t.flight_id=fid
 )
 ORDER BY substring(s.seat_no FROM '^[0-9]+')::integer,s.seat_no
 LIMIT 1
$$;
SELECT free_economy(26072501),free_economy(26110301);`,
  'Сначала получи кресла борта. Исключи уже выданные через NOT EXISTS, сравнив одновременно вылет и кресло. Для порядка извлеки цифры из начала seat_no и преобразуй в число. Поставь LIMIT 1.',
  'Два вылета могут использовать один борт. Занятое вчера кресло сегодня может быть свободным.',
  {probe:'SELECT free_economy(-1),free_economy(26102401); SELECT * FROM boarding'}),
  mix(checkin,'Практика · Выдай талон на выбранное место',
  'Теперь напиши вторую половину. Передавай готовое свободное место как параметр. Внутри процедуры вычисли оба номера и сохрани время.',
  'Создай issue(IN tid integer, IN sid integer, OUT msg text). Считай, что билет существует, талона ещё нет и место свободно. Добавь запись в boarding. Новый boarding_id и boarding_no — следующие после максимума по всей базе и по вылету соответственно. Укажи текущее время. Верни «Талон № N» с номером на вылете. Вызови для 10191 и 333203.',
  `CREATE PROCEDURE issue(IN tid integer, IN sid integer, OUT msg text)
LANGUAGE plpgsql AS $$
DECLARE fid int; new_id int; n int;
BEGIN
  LOCK TABLE boarding IN SHARE ROW EXCLUSIVE MODE;
  SELECT flight_id INTO fid FROM ticket WHERE ticket_id=tid;
  SELECT COALESCE(MAX(boarding_id),0)+1 INTO new_id FROM boarding;
  SELECT COALESCE(MAX(b.boarding_no),0)+1 INTO n
  FROM boarding b JOIN ticket t ON t.ticket_id=b.ticket_id
  WHERE t.flight_id=fid;
  INSERT INTO boarding(boarding_id,ticket_id,seat_id,boarding_no,registration_time)
  VALUES(new_id,tid,sid,n,LOCALTIMESTAMP);
  msg := format('Талон № %s',n);
END;
$$;
CALL issue(10191,333203,NULL);`,
  'Заведи три переменные для вылета и двух номеров. Затем INSERT со списком полей. Выходной текст собери через format. Для нового вылета счёт пойдёт с единицы.',
  'Проверка смотрит и на сообщение, и на строку в boarding. Теперь попробуй связать допуск и выдачу самостоятельно.',
  {probe:'SELECT boarding_id,ticket_id,seat_id,boarding_no,registration_time IS NOT NULL FROM boarding'})
];
