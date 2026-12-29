import {step,mix,ordered,readRows,filterRows,sortRows,link,linkFlight,groups,sumRows,updateOne} from './lessons.mjs';
import {task} from './defense.mjs';
const a='Строки и поля',g='Расчёты',s='Подзапросы',m='Множества',c='Временные результаты',w='Окна',d='Работа с таблицами';
const exact={labels:true,check:'order',must:['ORDER BY']};
const numbers=step(a,'Убери повторы и ограничь вывод',
 'DISTINCT оставляет одну строку каждого сочетания значений. ORDER BY задаёт порядок. LIMIT n показывает не более n строк, OFFSET k пропускает первые k. Без сортировки выбор первых строк непредсказуем.',
 'SELECT DISTINCT flight_id FROM ticket ORDER BY flight_id LIMIT 3;',
 'Номер вылета встречается один раз, даже если на него куплено несколько билетов.',
 'Верни два различных номера брони по возрастанию, пропустив самый маленький.',
 `SELECT ‹DISTINCT booking_id› FROM ticket
ORDER BY booking_id ‹LIMIT 2 OFFSET 1›;`,
 'Сначала DISTINCT, затем название поля. После сортировки укажи, сколько взять и сколько пропустить.',
 'Остались номера 1002 и 1003.',ordered);
const inList=step(a,'Сравни с набором значений',
 'После IN в круглых скобках перечисляют допустимые значения. OR достаточно одного верного условия, AND нужны оба. Группу вариантов лучше заключить в скобки. В шаблоне LIKE символ % означает любую последовательность знаков.',
 `SELECT route_no FROM route
WHERE departure_airport_id IN (111,112)
  AND schedule_pattern LIKE '%6%';`,
 'Маска расписания содержит цифру дня недели. % до и после 6 допускает любое положение цифры.',
 'Верни ticket_id для вылетов 26072501 или 26082401, только если цена больше 6000.',
 `SELECT ticket_id FROM ticket
WHERE ‹flight_id IN (26072501,26082401)›
  AND ‹price > 6000›;`,
 'Сначала запиши оба номера в IN, затем сравни поле price.',
 'Без скобок в длинном условии AND проверяется раньше OR.');
const blank=step(a,'Отличи пропуск от нуля',
 'NULL означает, что значение отсутствует. Сравнение = NULL не даст истину. Используй IS NULL для пропуска и IS NOT NULL для заполненного поля. COALESCE(a,b) берёт a, если оно есть, иначе b. AS задаёт заголовок результата.',
 'SELECT ticket_id, service_price, COALESCE(service_price,0) AS shown FROM ticket;',
 'Только показанная сумма стала нулём. В исходной строке значение не изменилось.',
 'Покажи ticket_id и колонку bag, заменив пустую стоимость багажа на 0. Отбери только билеты с незаполненным service_price.',
 `SELECT ticket_id, ‹COALESCE(baggage_price,0) AS bag›
FROM ticket WHERE ‹service_price IS NULL›;`,
 'Для вывода используй COALESCE. Для проверки другого поля после WHERE нужен IS NULL.',
 'Условия на два поля независимы. Нулевая услуга была бы заполненной.');
const dateFilter=step(a,'Сравни даты и время',
 'Дата DATE не содержит времени. timestamp содержит и дату, и время. Верхнюю границу периода удобно ставить строго до начала следующего дня. Целый месяц так не потеряет последний вечер.',
 `SELECT flight_id FROM flight
WHERE scheduled_departure >= DATE '2026-07-01'
  AND scheduled_departure < DATE '2026-08-01';`,
 'Конец месяца задан первым днём следующего месяца, который уже не входит в выборку.',
 'Оставь время и название событий за весь август 2026 года.',
 `SELECT status_time,status_name FROM history
WHERE ‹status_time >= DATE '2026-08-01'›
  AND ‹status_time < DATE '2026-09-01'›;`,
 'Даты заключи в одинарные кавычки. Левая граница входит, правая исключена.',
 'Это правило пригодится в ЛР 2.7 при двух датах в параметрах функции.');
const value=step(s,'Сравни с результатом запроса',
 'Вместо готового числа можно написать SELECT в скобках. Для > или = он должен вернуть одну строку и один столбец. AVG берёт среднее, MAX — наибольшее, MIN — наименьшее значение.',
 'SELECT ticket_id FROM ticket WHERE price = (SELECT MAX(price) FROM ticket);',
 'Внутри вычисляется самая большая цена. Снаружи отбираются подходящие билеты.',
 'Найди номера маршрутов с длительностью меньше средней.',
 `SELECT route_no FROM route
WHERE duration_min < (‹SELECT AVG(duration_min) FROM route›);`,
 'Внутренний запрос смотрит на все маршруты и возвращает одну среднюю длительность.',
 'Условие продолжает работать, даже если поменять все длительности.');
const nested=step(s,'Подставь список из другой таблицы',
 'IN принимает и подзапрос из одного столбца. Например, выбери номера пассажиров по билетам. Затем по этим номерам найди их имена в passenger. Один и тот же номер в списке не размножит строку внешнего запроса.',
 `SELECT full_name FROM passenger
WHERE passenger_id IN (
  SELECT passenger_id FROM ticket WHERE flight_id=26082401
);`,
 'Сначала попробуй выполнить только часть внутри скобок.',
 'Выведи номера броней, где есть билет дороже 30000. В основной части читай booking.',
 `SELECT booking_id FROM booking WHERE booking_id IN (
  ‹SELECT booking_id FROM ticket WHERE price > 30000›
);`,
 'Во внутреннем запросе нужен тот же тип номера, который сравнивается слева от IN.',
 'Внешняя таблица даёт одну строку на бронь.');
export const basics=[readRows,filterRows,sortRows,numbers,inList,blank,dateFilter,value,nested,
 mix(a,'Практика · Список для стойки',
 'Перед самостоятельной задачей выпиши для себя три вещи — столбцы, таблицу и условие.',
 'Покажи full_name и category_name для пассажиров, у которых есть билет дороже 20000. Каждого человека покажи один раз. Отсортируй по имени.',
 `SELECT full_name,category_name FROM passenger
WHERE passenger_id IN (SELECT passenger_id FROM ticket WHERE price>20000)
ORDER BY full_name;`,
 'Узнай passenger_id из ticket, затем используй его в условии IN снаружи.',
 'Для одних и тех же людей с несколькими билетами не должно появиться лишних строк.',ordered)];
export const baseTests=[
 task('pax','ЛР 2.3 · № 10','Пассажиры рейса','Дай список full_name, passport_no для пассажиров с билетами на 26072501. Каждый пассажир один раз. Упорядочь по full_name.',
 'SELECT full_name,passport_no FROM passenger WHERE passenger_id IN (SELECT passenger_id FROM ticket WHERE flight_id=26072501) ORDER BY full_name;',exact),
 task('mean','ЛР 2.3 · № 13','Пиковая цена','Выведи ticket_id и price всех билетов, стоящих строго больше среднего по компании. Порядок по ticket_id.',
 'SELECT ticket_id,price FROM ticket WHERE price>(SELECT AVG(price) FROM ticket) ORDER BY ticket_id;',exact),
 task('brand','ЛР 2.3 · № 11','Брони Airbus','Покажи booking_id бронирований с билетами на вылеты самолётов марки Airbus. Пройди цепочку от airplane через flight и ticket к booking. Сохрани уникальные номера по возрастанию.',
 "SELECT booking_id FROM booking WHERE booking_id IN(SELECT booking_id FROM ticket WHERE flight_id IN(SELECT flight_id FROM flight WHERE airplane_id IN(SELECT airplane_id FROM airplane WHERE brand='Airbus'))) ORDER BY booking_id;",exact)
];
const having=step(g,'Проверь целую группу',
 'WHERE отсеивает строки до подсчёта. HAVING отсеивает группы после подсчёта. Можно, например, оставить группы с двумя и более строками.',
 `SELECT flight_id, COUNT(*) AS n FROM ticket
WHERE price>10000 GROUP BY flight_id
HAVING COUNT(*)>=2;`,
 'Один дорогой и один дешёвый билет не пройдут. Оба должны быть дороже порога.',
 'Оставь брони с общей ценой билетов выше 30000.',
 `SELECT booking_id,SUM(price) AS total FROM ticket
GROUP BY booking_id ‹HAVING SUM(price)>30000›;`,
 'Повтори выражение суммы в условии HAVING. Имя total в этой части ещё недоступно.',
 'Здесь важна вся сумма брони, а не цена отдельного билета.');
const round=step(g,'Округли денежное значение',
 'Умножение пишут через *, деление через /. Для денег используется точный тип numeric. ROUND(x,2) округлит число до сотых. MIN и MAX пропускают значения NULL, как и AVG.',
 'SELECT MIN(price) AS low, MAX(price) AS high, ROUND(AVG(price),2) AS mean FROM ticket;',
 'У всей таблицы здесь один минимальный и один максимальный тариф.',
 'Для каждого билета выведи ticket_id и скидку в рублях как discount. Умножь actual_rate на discount_percent, раздели на 100 и округли до сотых.',
 `SELECT ticket_id, ‹ROUND(actual_rate * discount_percent / 100,2)› AS discount
FROM ticket;`,
 'У функции ROUND внутри скобок два аргумента — расчёт и число знаков после точки.',
 'В строках с неизвестным процентом скидка осталась NULL.');
const caseValue=step(g,'Преврати число в категорию',
 'CASE возвращает значение. Каждая ветка WHEN задаёт условие, THEN — ответ. ELSE сработает, если не подошло ни одно условие. Закончи словом END. BETWEEN включает оба края.',
 `SELECT ticket_id, CASE WHEN price > 20000 THEN 'Дорого'
 ELSE 'Обычно' END AS band FROM ticket;`,
 'Каждому билету досталась ровно одна подпись. Одинаковые подписи можно собрать в группу.',
 'Раздели билеты на купленные за 0–10 дней включительно («Скоро») и остальные («Позже»). Покажи подпись и число по каждой группе.',
 `SELECT CASE WHEN ‹days_before_flight BETWEEN 0 AND 10›
THEN 'Скоро' ELSE 'Позже' END AS band,COUNT(*) AS n
FROM ticket GROUP BY ‹band›;`,
 'Для условия нужен столбец days_before_flight. После GROUP BY можно написать имя категории.',
 'Подпись стала признаком, по которому мы считаем билеты.');
const dow=step(g,'Извлеки часть даты',
 'EXTRACT берёт часть даты или времени. YEAR — год, MONTH — месяц, DOW — номер дня недели от 0 для воскресенья до 6 для субботы. Внутри скобок перед полем пишется FROM.',
 'SELECT EXTRACT(MONTH FROM booking_date) AS m,COUNT(*) FROM booking GROUP BY m;',
 'Месяц превращается в число, доступное для группировки.',
 'Покажи номер дня недели weekday у каждого события вместе с history_id.',
 'SELECT history_id, ‹EXTRACT(DOW FROM status_time)› AS weekday FROM history;',
 'Источник — время события status_time, нужна часть DOW.',
 'В отличие от имени месяца, числовое значение легко сортировать.');
export const totals=[sumRows,groups,blank,having,round,caseValue,dow,
 mix(g,'Практика · Сумма услуг',
 'Соедини обработку пропусков и ограничение на сумму в группе.',
 'По каждому вылету выведи flight_id и сумму service_price AS fees. Считай пропуск нулём. Верни только группы с суммой больше 500.',
 'SELECT flight_id,SUM(COALESCE(service_price,0)) AS fees FROM ticket GROUP BY flight_id HAVING SUM(COALESCE(service_price,0))>500;',
 'Сначала COALESCE внутри SUM, затем GROUP BY и HAVING.',
 'Если все строки группы пустые, итог станет нулём.')];
export const totalTests=[
 task('days','ЛР 2.3 · № 1','Брони по дням','Выведи booking_date и число броней bookings_count за каждую дату оформления. Упорядочь по дате.',
 'SELECT booking_date,COUNT(*) AS bookings_count FROM booking GROUP BY booking_date ORDER BY booking_date;',exact),
 task('week','ЛР 2.3 · № 2','Сбои по дням недели','По статусам «Задержан» и «Отменен» покажи номер дня недели weekday (воскресенье — 0) и число таких событий deviations_count. Отсортируй по weekday.',
 "SELECT EXTRACT(DOW FROM status_time) AS weekday,COUNT(*) AS deviations_count FROM history WHERE status_name IN ('Задержан','Отменен') GROUP BY weekday ORDER BY weekday;",exact),
 task('luggage','ЛР 2.3 · № 7','Выручка за багаж','Выведи flight_id и общую стоимость багажа baggage_total. Считай пропуск нулём, оставь вылеты с суммой строго больше 1000. Отсортируй по номеру вылета.',
 'SELECT flight_id,SUM(COALESCE(baggage_price,0)) AS baggage_total FROM ticket GROUP BY flight_id HAVING SUM(COALESCE(baggage_price,0))>1000 ORDER BY flight_id;',exact),
 task('discount','ЛР 2.3 · № 4','Границы скидки',
 'Сгруппируй билеты по сроку покупки. Для 0–1 дней категория «В день вылета», для 2–10 — «Краткосрочно», далее «Долгосрочно». Покажи booking_category, min_discount_percent, max_discount_percent, min_discount_rub, max_discount_rub. Рубли считаются от actual_rate с округлением до сотых. Не заменяй пропуски нулями. Сортируй по категории.',
 `SELECT CASE WHEN days_before_flight<=1 THEN 'В день вылета' WHEN days_before_flight<=10 THEN 'Краткосрочно' ELSE 'Долгосрочно' END AS booking_category,
 MIN(discount_percent) AS min_discount_percent,MAX(discount_percent) AS max_discount_percent,
 ROUND(MIN(actual_rate*discount_percent/100),2) AS min_discount_rub,ROUND(MAX(actual_rate*discount_percent/100),2) AS max_discount_rub
 FROM ticket GROUP BY booking_category ORDER BY booking_category;`,{...exact,change:'UPDATE ticket SET days_before_flight=1 WHERE ticket_id=10022;'})
];
const missing=step(s,'Оставь строки без пары',
 'LEFT JOIN сохраняет всё из таблицы слева, даже если совпадений нет. В этом случае все поля справа будут NULL. Условие IS NULL на обязательный ключ правой таблицы оставляет именно такие строки.',
 `SELECT b.booking_id, t.ticket_id FROM booking b
LEFT JOIN ticket t ON b.booking_id = t.booking_id;`,
 'У брони 1020 нет билетов. Она всё равно есть в результате.',
 'Найди номера вылетов без билетов.',
 `SELECT f.flight_id FROM flight f
‹LEFT JOIN› ticket t ON f.flight_id=t.flight_id
WHERE ‹t.ticket_id IS NULL›;`,
 'Поставь вылеты слева. Для отсутствующего билета поле t.ticket_id будет пустым.',
 'Обычный JOIN потерял бы вылет без продаж ещё до фильтра.');
const exists=step(s,'Проверь, есть ли хотя бы одна строка',
 'EXISTS отвечает на вопрос о наличии строки. SELECT 1 внутри читается как «подойдёт любая строка». Свяжи проверку с внешним запросом, иначе все строки снаружи получат один и тот же ответ. NOT EXISTS проверяет отсутствие.',
 `SELECT b.booking_id FROM booking b
WHERE EXISTS (SELECT 1 FROM ticket t WHERE t.booking_id = b.booking_id);`,
 'Бронь появится один раз, даже если подходит несколько билетов.',
 'Покажи пассажиров без билетов. Нужен столбец full_name.',
 `SELECT p.full_name FROM passenger p
WHERE ‹NOT EXISTS› (SELECT 1 FROM ticket t WHERE ‹t.passenger_id=p.passenger_id›);`,
 'Привяжи проверку к номеру рассматриваемого человека p.passenger_id.',
 'При проверке следующей строки значение внешнего p.passenger_id уже другое.');
const correlated=step(s,'Сравни с соседями по группе',
 'Когда подзапрос обращается к внешней строке, он называется коррелированным. Дай копиям таблицы разные имена. Во внутренней копии оставь только билеты того же вылета, что у текущего билета.',
 `SELECT t.ticket_id, t.flight_id,
  (SELECT COUNT(*) FROM ticket x WHERE x.flight_id=t.flight_id) AS n
FROM ticket t;`,
 'Разные билеты одного вылета получат одинаковое значение n.',
 'Покажи ticket_id и среднюю цену на его вылете под именем mean.',
 `SELECT t.ticket_id,
  (SELECT ‹AVG(x.price)› FROM ticket x WHERE ‹x.flight_id=t.flight_id›) AS mean
FROM ticket t;`,
 'Сравни flight_id двух разных копий. Считай AVG во внутренней.',
 'Без сравнения номеров вылетов получилась бы средняя по всей компании.');
export const joins=[link,linkFlight,missing,nested,value,exists,correlated,
 mix(s,'Практика · Сравни билеты',
 'Совмести две копии таблицы и фильтр сравнения.',
 'Верни ticket_id и price билетов дешевле средней цены в их собственной брони. Упорядочь по ticket_id.',
 'SELECT t.ticket_id,t.price FROM ticket t WHERE t.price<(SELECT AVG(x.price) FROM ticket x WHERE x.booking_id=t.booking_id) ORDER BY t.ticket_id;',
 'Сравни цену с подзапросом AVG и привяжи booking_id внутренней таблицы к внешней.',
 'Если в брони всего один билет, он стоит ровно столько, сколько средняя, и в ответ не попадёт.',ordered)];
export const joinTests=[
 task('unsold','ЛР 2.3 · № 16','Маршруты без продаж','Выведи route_no и distance_km маршрутов, ни на один вылет которых не продано билетов. Примени EXISTS или NOT EXISTS. Упорядочь по route_no.',
 'SELECT route_no,distance_km FROM route r WHERE NOT EXISTS (SELECT 1 FROM flight f JOIN ticket t USING(flight_id) WHERE f.route_id=r.route_id) ORDER BY route_no;',
 {...exact,must:['EXISTS','ORDER BY'],before:"INSERT INTO route VALUES (999,211,421,'TEST-9',120,900,'1');INSERT INTO flight VALUES(909,999,1111,'2026-10-10');"}),
 task('city','ЛР 2.3 · № 14','Города с высокой выручкой','Верни city_name городов прибытия с общей выручкой по билетам свыше 50000. Каждый город один раз, в алфавитном порядке.',
 'SELECT c.city_name FROM city c JOIN airport a USING(city_id) JOIN route r ON r.arrival_airport_id=a.airport_id JOIN flight f USING(route_id) JOIN ticket t USING(flight_id) GROUP BY c.city_id,c.city_name HAVING SUM(t.price)>50000 ORDER BY c.city_name;',exact),
 task('gap','ЛР 2.3 · № 15','Отклонение внутри вылета','Для билетов дороже средней цены своего вылета покажи ticket_id, flight_id, price, price_deviation — превышение средней с округлением до сотых. Сортировка по ticket_id.',
 'SELECT t.ticket_id,t.flight_id,t.price,ROUND(t.price-(SELECT AVG(x.price) FROM ticket x WHERE x.flight_id=t.flight_id),2) AS price_deviation FROM ticket t WHERE t.price>(SELECT AVG(x.price) FROM ticket x WHERE x.flight_id=t.flight_id) ORDER BY ticket_id;',exact)
];
const cte=step(c,'Дай подзапросу короткое имя',
 'Строка WITH имя AS (SELECT …) даёт временному набору строк имя для одной команды. Это обобщённое табличное выражение, или CTE. За скобкой сразу начинается основной запрос. Через запятую можно объявить следующий CTE.',
 `WITH prices AS (
 SELECT ticket_id,price FROM ticket WHERE price>20000
)
SELECT COUNT(*) AS n FROM prices;`,
 'Сначала получаем дорогие билеты. Затем считаем строки уже в этом списке.',
 'Собери в CTE с именем sales все ticket_id и price. Покажи из него только билеты дешевле 10000.',
 `‹WITH sales AS› (
 SELECT ticket_id,price FROM ticket
)
SELECT * FROM ‹sales WHERE price < 10000›;`,
 'Одна точка с запятой ставится в конце всего выражения.',
 'После неё имя sales перестаёт существовать.',{must:['WITH']});
export const sets=[
 step(m,'Склей два списка',
 'UNION ALL ставит строки второго запроса после первого. Число столбцов должно совпасть, а их типы должны быть совместимы. UNION без ALL убирает одинаковые строки. Имена результата берутся из первого запроса.',
 `SELECT 1 AS n UNION ALL SELECT 1;`,
 'Две единицы означают два совпадения. Обычный UNION оставит одну.',
 'Получите без повторов номера аэропортов отправления и прибытия в одном поле airport_id.',
 `SELECT departure_airport_id AS airport_id FROM route
‹UNION›
SELECT arrival_airport_id FROM route;`,
 'Нужна операция объединения, которая удаляет дубликаты.',
 'Один аэропорт может одновременно быть отправлением и прибытием.',{must:['UNION']}),
 step(m,'Найди общие и отсутствующие номера',
 'INTERSECT оставляет только строки, встречающиеся в обеих выборках. EXCEPT вычитает из первой выборки вторую. Сравнение идёт по всем выбранным полям. Для номеров оставь только номер.',
 `SELECT departure_airport_id FROM route
INTERSECT
SELECT arrival_airport_id FROM route;`,
 'Это аэропорты, у которых есть и отправления, и прибытия.',
 'Покажи номера вылетов без билетов через разность двух множеств.',
 `SELECT flight_id FROM flight
‹EXCEPT›
SELECT flight_id FROM ticket;`,
 'Сначала весь список из flight, затем вычти те вылеты, которые упомянуты в ticket.',
 'Порядок списков имеет значение. Если поменять их местами, ответ изменится.',{must:['EXCEPT']}),
 dateFilter,linkFlight,groups,cte,
 step(c,'Сравни часть с общим итогом',
 'Доля в процентах — часть, умноженная на 100 и делённая на общий итог. Сначала собери суммы по группам. Один подзапрос в скобках даёт общее значение для всех групп. ROUND с аргументом 2 оставляет две цифры после точки.',
 `WITH sales AS (
  SELECT booking_id, SUM(price) AS amount
  FROM ticket GROUP BY booking_id
)
SELECT booking_id, amount,
       ROUND(amount * 100.0 / (SELECT SUM(price) FROM ticket), 2) AS pct
FROM sales;`,
 'В числителе выручка от одной брони. В знаменателе сумма цен по всей таблице. После округления сумма долей может немного отличаться от 100.',
 'Найди долю каждого вылета в общей стоимости билетов. Покажи flight_id, amount и pct в процентах с точностью до сотых.',
 `WITH sales AS (
  SELECT flight_id, SUM(price) AS amount
  FROM ticket GROUP BY ‹flight_id›
)
SELECT flight_id, amount,
       ROUND(‹amount * 100.0 / (SELECT SUM(price) FROM ticket)›, 2) AS pct
FROM sales;`,
 'Группируй по вылету. В числителе используй amount. Для знаменателя посчитай SUM(price) по всем билетам, без группировки.',
 'Если группой станет самолёт, к ticket потребуется присоединить flight, чтобы узнать airplane_id.',{labels:true,must:['WITH']}),
 mix(c,'Практика · Популярные вылеты',
 'Один CTE можно прочитать несколько раз. Сначала посчитай продажи по вылетам, затем сравни группы между собой.',
 'Через WITH найди среди вылетов с продажами те, у которых число билетов выше среднего числа билетов на такой вылет. Верни flight_id и n.',
 `WITH sold AS (SELECT flight_id,COUNT(*) AS n FROM ticket GROUP BY flight_id)
SELECT flight_id,n FROM sold WHERE n>(SELECT AVG(n) FROM sold);`,
 'Во внешнем запросе используй FROM sold, а внутри условия — подзапрос SELECT AVG(n) FROM sold.',
 'В среднем участвуют только те группы, которые есть в sold.',{must:['WITH']})
];
export const setTests=[
 task('journal','ЛР 2.5 · № 1','Журнал операций','Объедини все изменения статусов из history и выдачи талонов из boarding за 10–12 августа 2026 включительно. Сохрани повторы. Поля event_time и event_type. Метки «Изменение статуса рейса» и «Выдача посадочного талона». Порядок хронологический.',
 `SELECT status_time AS event_time,'Изменение статуса рейса' AS event_type FROM history WHERE status_time>='2026-08-10' AND status_time<'2026-08-13'
 UNION ALL SELECT registration_time,'Выдача посадочного талона' FROM boarding WHERE registration_time>='2026-08-10' AND registration_time<'2026-08-13' ORDER BY event_time;`,
 {...exact,must:['UNION ALL','ORDER BY'],change:"INSERT INTO history VALUES(93,26081101,'Посадка','2026-08-11 22:30');"}),
 task('business','ЛР 2.5 · № 3','Бизнес-класс','Верни airplane_id всех самолётов, на места бизнес-класса которых не выдано ни одного талона. Вычти множество самолётов с такими талонами, отсортируй по airplane_id.',
 "SELECT airplane_id FROM airplane EXCEPT SELECT airplane_id FROM seat JOIN boarding USING(seat_id) WHERE fare_conditions='Бизнес' ORDER BY airplane_id;",{...exact,must:['EXCEPT','ORDER BY']}),
 task('airport','ЛР 2.5 · № 4','Загруженные аэропорты','В CTE посчитай количество вылетов по каждому аэропорту отправления. Выведи airport_name, flights_count для аэропортов с числом вылетов выше среднего по аэропортам с вылетами. Отсортируй по убыванию числа вылетов.',
 `WITH loads AS (SELECT departure_airport_id AS airport_id,COUNT(*) AS flights_count FROM flight JOIN route USING(route_id) GROUP BY departure_airport_id)
 SELECT airport_name,flights_count FROM loads JOIN airport USING(airport_id) WHERE flights_count>(SELECT AVG(flights_count) FROM loads) ORDER BY flights_count DESC;`,
 {sort:1,labels:true,must:['WITH','ORDER BY']}),
 task('revenue','ЛР 2.5 · № 6','Доля самолёта в выручке',
 'Через CTE найди суммарную стоимость проданных билетов на каждый самолёт. Для самолётов с продажами выведи brand, model, выручку revenue и её долю в общей выручке по билетам в процентах revenue_share_pct с точностью до сотых. Упорядочь от большей доли к меньшей.',
 `WITH amounts AS (
 SELECT f.airplane_id, SUM(t.price) AS revenue FROM ticket t
 JOIN flight f USING(flight_id) GROUP BY f.airplane_id
 )
 SELECT a.brand,a.model,q.revenue,
 ROUND(q.revenue*100.0/(SELECT SUM(price) FROM ticket),2) AS revenue_share_pct
 FROM amounts q JOIN airplane a USING(airplane_id)
 ORDER BY revenue_share_pct DESC;`,
 {sort:3,labels:true,must:['WITH','ORDER BY']})
];
export const changes=[
 step(d,'Создай таблицу с ключом',
 'CREATE TABLE задаёт имя и список полей. После имени поля пишут тип — integer для целого, text для текста, numeric для точной суммы. PRIMARY KEY запрещает повторы и пропуски у идентификатора. NOT NULL делает поле обязательным. UNIQUE запрещает повтор ненулевого значения. CHECK проверяет условие, REFERENCES — существование связанной строки.',
 `CREATE TABLE note(id integer PRIMARY KEY, label text NOT NULL);
INSERT INTO note(id,label) VALUES(1,'Проверено');
SELECT * FROM note;`,
 'Три команды выполняются по порядку. Новая таблица живёт до конца этого запуска.',
 'Сделай поле ticket_id ссылкой на ticket(ticket_id), а amount положительным числом. Верни содержимое refunds.',
 `CREATE TABLE refunds(id integer PRIMARY KEY,
ticket_id integer ‹REFERENCES ticket(ticket_id)›,
amount numeric ‹CHECK(amount>0)›);
INSERT INTO refunds VALUES(1,10011,700);
SELECT * FROM refunds;`,
 'После REFERENCES укажи имя другой таблицы с полем в скобках. Внутри CHECK — неравенство.',
 'Ссылка не даст оформить возврат на несуществующий билет.',{must:['REFERENCES','CHECK']}),
 updateOne,cte,
 step(d,'Меняй только отобранные строки',
 'DELETE FROM удаляет строки. WHERE ограничивает изменение, RETURNING показывает затронутые поля. Проверь условие через SELECT до удаления. BEGIN открывает транзакцию, ROLLBACK отменяет внесённые изменения. В тренажёре все эти операции локальны.',
 `BEGIN;
DELETE FROM history WHERE flight_id=26091001 RETURNING history_id;
ROLLBACK;
SELECT history_id FROM history WHERE flight_id=26091001;`,
 'Тот же номер виден при удалении и после отмены. COMMIT вместо ROLLBACK подтвердил бы изменение в обычной базе.',
 'Внутри транзакции удали из history только записи вылета 26070101. Верни их номера и отмени изменение.',
 `BEGIN;
DELETE FROM history WHERE ‹flight_id=26070101› RETURNING history_id;
‹ROLLBACK;›`,
 'Нужно условие на flight_id перед RETURNING. После первой точки с запятой отмени транзакцию.',
 'Для настоящей базы перед изменением нужно отдельно проверить выборку.',{must:['DELETE','ROLLBACK'],probe:'SELECT * FROM history'}),
 linkFlight,
 mix(d,'Практика · Отбери и измени',
 'Значение может зависеть от списка из CTE. Тот же временный список подключается к UPDATE через IN.',
 'Используя CTE, найди номера билетов вылета 26072501. Установи service_price 100 только у этих билетов. Не меняй другие поля.',
 'WITH ids AS (SELECT ticket_id FROM ticket WHERE flight_id=26072501) UPDATE ticket SET service_price=100 WHERE ticket_id IN (SELECT ticket_id FROM ids);',
 'Опиши ids, а в главной команде UPDATE используй WHERE ticket_id IN (SELECT ticket_id FROM ids).',
 'Перепроверь, что у других вылетов сервис не изменился.',{must:['WITH','UPDATE'],probe:'SELECT * FROM ticket'})
];
export const changeTests=[
 task('remove','ЛР 2.5 · № 8','Очистка журнала','Через CTE найди вылеты, для которых в сентябре 2026 записан статус «Отменен». Удали из history все события этих вылетов, включая другие статусы. Сохрани все остальные записи.',
 "WITH ids AS (SELECT flight_id FROM history WHERE status_name='Отменен' AND status_time>='2026-09-01' AND status_time<'2026-10-01') DELETE FROM history WHERE flight_id IN (SELECT flight_id FROM ids);",
 {ignoreOutput:true,probe:'SELECT * FROM history',must:['WITH','DELETE'],change:"INSERT INTO history VALUES(99,26100101,'Отменен','2026-10-01'),(100,26091001,'План','2026-08-01');"}),
 task('kids','ЛР 2.5 · № 7','Детский набор','Используй CTE, чтобы отобрать билеты пассажиров «Ребенок» на маршрутах длиннее 4000 км. Для этих билетов назначь service_price 2500 и вычти 2500 из actual_rate. Итоговую price и остальные данные сохрани.',
 "WITH ids AS (SELECT ticket_id FROM ticket JOIN passenger USING(passenger_id) JOIN flight USING(flight_id) JOIN route USING(route_id) WHERE category_name='Ребенок' AND distance_km>4000) UPDATE ticket SET service_price=2500,actual_rate=actual_rate-2500 WHERE ticket_id IN(SELECT ticket_id FROM ids);",
 {ignoreOutput:true,must:['WITH','UPDATE'],probe:'SELECT * FROM ticket',change:'UPDATE route SET distance_km=4000 WHERE route_id=11231101;'}),
 task('add','По ЛР 2.6 · № 2','Новый маршрут','Добавь в route запись с route_id 11242101, из аэропорта 112 в 421. Номер FLY-242, длительность 310 минут, расстояние 2150 км, дни «246». Затем выведи все поля добавленного маршрута.',
 "INSERT INTO route VALUES(11242101,112,421,'FLY-242',310,2150,'246');SELECT * FROM route WHERE route_id=11242101;",
 {probe:'SELECT * FROM route',must:['INSERT']})
].reverse();
export const windows=[
 linkFlight,groups,cte,
 step(w,'Сохрани каждую строку рядом с итогом',
 'GROUP BY сворачивает строки в группы. Если после SUM или AVG добавить OVER (), итог проставится рядом с каждой строкой. Пустые скобки обозначают все строки после фильтра.',
 'SELECT ticket_id,price,SUM(price) OVER () AS total FROM ticket;',
 'Цены разные, а общая сумма повторяется. Это позволяет посчитать долю каждой цены.',
 'Покажи ticket_id, price и долю в общей сумме в процентах с округлением до двух знаков AS pct.',
 `SELECT ticket_id,price,
 ROUND(price * 100 / ‹SUM(price) OVER ()›,2) AS pct
FROM ticket;`,
 'В знаменателе нужен общий итог по всем строкам. Для него окно оставь пустым.',
 'В результате столько же строк, сколько билетов. Сумма округлённых долей может немного отличаться от 100.',{must:['OVER']}),
 step(w,'Раздели окно по вылетам',
 'PARTITION BY начинает подсчёт заново при смене группы. Если внутри OVER добавить ORDER BY, SUM с обычной рамкой считает накопительный итог вплоть до текущего значения порядка, включая другие строки с таким же значением.',
 `SELECT flight_id,ticket_id,price,
 SUM(price) OVER (PARTITION BY flight_id ORDER BY ticket_id) AS running
FROM ticket ORDER BY flight_id,ticket_id;`,
 'Первая строка вылета содержит только свою цену. Следующая прибавляет свою цену к предыдущей.',
 'Поставь рядом с ticket_id нарастающий итог total по своей брони в порядке ticket_id.',
 `SELECT ticket_id,SUM(price) OVER (
 ‹PARTITION BY booking_id ORDER BY ticket_id›
) AS total FROM ticket;`,
 'Внутри скобок сначала укажи ключ группы booking_id, затем поле порядка ticket_id.',
 'Один и тот же порядок можно задать внутри окна для расчёта и снаружи для показа.',{must:['OVER']}),
 step(w,'Реши, как нумеровать равные цены',
 'ROW_NUMBER() выдаёт каждой строке отдельный номер. RANK() для ничьей даёт места 1, 1, 3. DENSE_RANK() оставляет места без пропусков — 1, 1, 2. Чтобы сохранить равенство, не добавляй уникальный номер в критерий ранга.',
 `SELECT price,RANK() OVER(ORDER BY price DESC) AS place,
 DENSE_RANK() OVER(ORDER BY price DESC) AS dense
FROM ticket;`,
 'Сравни цены двух билетов по 40000 и номера у следующего билета.',
 'Для каждого билета выведи ticket_id и место pos в его вылете от самого дорогого без пропуска мест.',
 `SELECT ticket_id, ‹DENSE_RANK()› OVER(
 PARTITION BY flight_id ORDER BY price DESC
) AS pos FROM ticket;`,
 'Выбери функцию, которая после двух первых присвоит следующее место 2.',
 'Первая позиция каждого вылета получит ранг 1.',{must:['DENSE_RANK']}),
 step(w,'Обратись к предыдущей строке',
 'LAG(поле) берёт значение у предыдущей записи в порядке окна. У первой записи результат NULL. При вычитании времени получается интервал. EXTRACT(EPOCH FROM интервал) переводит его в секунды. Для минут раздели на 60.',
 `SELECT flight_id,status_time,
 LAG(status_time) OVER(PARTITION BY flight_id ORDER BY status_time) AS previous
FROM history;`,
 'У первого события каждого вылета нет предыдущего времени.',
 'Выведи history_id и предыдущий статус в пределах вылета под именем prev. События упорядочь по status_time.',
 `SELECT history_id,‹LAG(status_name) OVER(PARTITION BY flight_id ORDER BY status_time)› AS prev
FROM history;`,
 'Внутрь LAG помести status_name. Границы окна и порядок задай по образцу.',
 'Первому событию на каждом вылете соответствует пропуск.',{must:['LAG']}),
 mix(w,'Практика · Первый билет',
 'Номер окна ещё нельзя использовать в WHERE той же выборки. Помести расчёт в CTE, а отбор сделай после него.',
 'В каждом вылете с продажами выбери самый дорогой билет. При равной цене возьми меньший ticket_id. Покажи flight_id, ticket_id, price.',
 `WITH ranked AS (
 SELECT flight_id,ticket_id,price,
 ROW_NUMBER() OVER(PARTITION BY flight_id ORDER BY price DESC,ticket_id) AS pos
 FROM ticket
)
SELECT flight_id,ticket_id,price FROM ranked WHERE pos=1;`,
 'Обозначь номер ROW_NUMBER как pos в запросе после WITH. Из CTE выбери строки pos = 1.',
 'Так даже при одинаковых ценах останется ровно один билет.',{must:['OVER','WITH']})
];
export const windowTests=[
 task('flow','ЛР 2.5 · № 10','Нарастающая выручка','По продажам за III квартал 2026 выведи route_no, sale_date, price, cumulative_revenue. Накапливай выручку отдельно по номеру маршрута в порядке даты продажи. У продаж одной даты на маршруте итог на конец дня совпадает. Отсортируй по маршруту и дате.',
 `SELECT r.route_no,t.sale_date,t.price,SUM(t.price) OVER(PARTITION BY r.route_no ORDER BY t.sale_date) AS cumulative_revenue FROM ticket t JOIN flight f USING(flight_id) JOIN route r USING(route_id) WHERE t.sale_date BETWEEN '2026-07-01' AND '2026-09-30' ORDER BY r.route_no,t.sale_date;`,
 {labels:true,sort:[0,1],must:['OVER','ORDER BY@2']}),
 task('share','ЛР 2.5 · № 9','Доля каждого билета','По каждому билету верни route_no, город прилёта arrival_city, price, полную выручку total_revenue и долю цены от неё в процентах share_pct с округлением до двух знаков. Используй оконный расчёт. Упорядочь доли по убыванию.',
 'SELECT route_no,city_name AS arrival_city,price,SUM(price) OVER() AS total_revenue,ROUND(price*100/SUM(price) OVER(),2) AS share_pct FROM ticket JOIN flight USING(flight_id) JOIN route USING(route_id) JOIN airport ON arrival_airport_id=airport_id JOIN city USING(city_id) ORDER BY share_pct DESC;',
 {sort:4,labels:true,must:['OVER','ORDER BY']}),
 task('rank','ЛР 2.5 · № 11','Ранг билета','Для самолётов класса «Среднемагистральный» выведи flight_id, route_no, brand, model, full_name, price и price_rank. Ранг внутри вылета от дорогих билетов к дешёвым. Совпадающие цены получают одинаковое место, без пропусков дальше. Сортируй по вылету и рангу.',
 `SELECT flight_id,route_no,brand,model,full_name,price,DENSE_RANK() OVER(PARTITION BY flight_id ORDER BY price DESC) AS price_rank
 FROM ticket JOIN flight USING(flight_id) JOIN route USING(route_id) JOIN airplane USING(airplane_id) JOIN passenger USING(passenger_id)
 WHERE airplane_class='Среднемагистральный' ORDER BY flight_id,price_rank;`,
 {labels:true,sort:[0,6],must:['OVER','ORDER BY@2'],change:"UPDATE ticket SET price=23000 WHERE ticket_id IN (10021,10022);INSERT INTO ticket VALUES(77771,1001,102,26070101,'2026-06-02',29,10000,10000,NULL,NULL,0,10000);"}),
 task('lag','ЛР 2.5 · № 12','Хронометраж в Пулково','Для вылетов из аэропорта 131 по событиям журнала верни flight_id, route_no, текущий статус current_status, предыдущий prev_status, разницу в целых минутах diff_minutes. На первом событии оставь два последних поля NULL. Используй CTE и оконное смещение. Сортировка по вылету и времени события.',
 `WITH h AS (SELECT flight_id,route_no,status_name AS current_status,status_time,
 LAG(status_name) OVER(PARTITION BY flight_id ORDER BY status_time) AS prev_status,
 LAG(status_time) OVER(PARTITION BY flight_id ORDER BY status_time) AS prev_time FROM history JOIN flight USING(flight_id)
 JOIN route USING(route_id) WHERE departure_airport_id=131)
 SELECT flight_id,route_no,current_status,prev_status,(EXTRACT(EPOCH FROM (status_time-prev_time))/60)::int AS diff_minutes FROM h ORDER BY flight_id,status_time;`,
 {...exact,must:['WITH','LAG','ORDER BY@2'],change:"INSERT INTO history VALUES(78,26110101,'Посадка','2026-11-01 01:05');"})
];
