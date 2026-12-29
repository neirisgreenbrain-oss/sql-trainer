// Билеты переформулированы для учебных данных. В редактор передаём только условие.
export const task=(id,source,title,prompt,answer,options={})=>({id,source,title,prompt,answer,...options});
const sales=`CREATE VIEW v_ticket_sales_report AS
 SELECT t.ticket_id,r.route_no,f.scheduled_departure,p.full_name,p.category_name,t.price
 FROM ticket t JOIN passenger p USING(passenger_id)
 JOIN flight f USING(flight_id) JOIN route r USING(route_id);`;
const routes=`INSERT INTO v_sheremetyevo_routes
(route_id,departure_airport_id,arrival_airport_id,route_no,duration_min,distance_km,schedule_pattern)
VALUES (11142101,111,421,'FLY-243',310,2150,'246')`;
const routeProbe=`DO $$ BEGIN
 BEGIN UPDATE v_sheremetyevo_routes SET departure_airport_id=111 WHERE route_id=11242101;
 EXCEPTION WHEN with_check_option_violation THEN NULL; END;
 BEGIN ${routes}; EXCEPTION WHEN with_check_option_violation THEN NULL; END;
END $$;
SELECT * FROM route;
SELECT * FROM v_sheremetyevo_routes;
SELECT is_insertable_into,is_updatable,check_option<>'NONE' FROM information_schema.views
WHERE table_schema='public' AND table_name='v_sheremetyevo_routes';`;
const ticketState='SELECT * FROM ticket';
export const final26=[
 task('photo','Задание с фото','Билеты студентов',
 'Создай представление v_exam_ticket_passengers по ticket и passenger. Поля по порядку — ticket_id, full_name, category_name, price. В нём должны быть все билеты. Затем из представления выведи те же поля для студентов категории «Студент» с ценой строго выше 15 000 по убыванию цены.',
 `CREATE VIEW v_exam_ticket_passengers AS SELECT ticket_id,full_name,category_name,price FROM ticket JOIN passenger USING(passenger_id);
 SELECT * FROM v_exam_ticket_passengers WHERE category_name='Студент' AND price>15000 ORDER BY price DESC;`,
 {must:['VIEW','ORDER BY'],probe:'SELECT * FROM v_exam_ticket_passengers',sort:3,labels:true}),
 task('sales','ЛР 2.6 · № 1','Витрина продаж',
 'Создай v_ticket_sales_report по всем билетам, вылетам, маршрутам и пассажирам. Сохрани поля в порядке ticket_id, route_no, scheduled_departure, full_name, category_name, price. Затем выведи из представления все эти поля для категории «Студент» по убыванию цены.',
 sales+` SELECT * FROM v_ticket_sales_report WHERE category_name='Студент' ORDER BY price DESC;`,
 {must:['VIEW','ORDER BY'],probe:'SELECT * FROM v_ticket_sales_report',sort:5,labels:true}),
 task('replace','ЛР 2.6 · № 3','Отклонение от базового тарифа',
 'В базе уже есть v_ticket_sales_report из задания № 1. Поля — ticket_id, route_no, scheduled_departure, full_name, category_name, price. Без удаления представления добавь в конец base_rate и разницу price минус base_rate под именем price_diff. Из обновлённого представления выведи все поля билетов дешевле базового тарифа.',
 sales.replace('CREATE VIEW','CREATE OR REPLACE VIEW').replace('t.price\n','t.price,t.base_rate,t.price-t.base_rate AS price_diff\n')+' SELECT * FROM v_ticket_sales_report WHERE price_diff<0;',
 {before:sales,probe:'SELECT * FROM v_ticket_sales_report',labels:true,must:['CREATE OR REPLACE VIEW'],forbid:['DROP']}),
 task('hub','ЛР 2.6 · № 2','Расписание одного аэропорта',
 'Создай обновляемое представление v_sheremetyevo_routes со всеми полями route для аэропорта вылета 112. Запрети вставку и изменение через него с другим аэропортом вылета. Добавь через представление маршрут 11242101 из 112 в 421, рейс FLY-242, 310 минут, 2150 км, дни «246». Неверную вставку из 111 и смену аэропорта проверит тренажёр. Не оставляй необработанную ошибку в скрипте.',
 `CREATE VIEW v_sheremetyevo_routes AS SELECT * FROM route WHERE departure_airport_id=112 WITH CHECK OPTION;
 INSERT INTO v_sheremetyevo_routes VALUES (11242101,112,421,'FLY-242',310,2150,'246');`,
 {must:['VIEW','INSERT INTO (?:public[.])?v_sheremetyevo_routes'],ignoreOutput:true,probe:routeProbe}),
 task('target','ЛР 2.6 · № 4','Сравнение с планом',
 'В блоке PL/pgSQL объяви три переменные — для порога 35000.00, цены билета 10081 с привязкой к типу ticket.price и разницы «цена минус порог». Прочитай цену из ticket и выведи одно сообщение.\nЦелевой порог: [порог] руб. | Фактическая цена билета: [цена] руб. | Отклонение: [разница] руб.',
 `DO $$ DECLARE lim numeric:=35000.00; cost ticket.price%TYPE; delta numeric;
 BEGIN SELECT price INTO cost FROM ticket WHERE ticket_id=10081;
 delta:=cost-lim;
 RAISE NOTICE 'Целевой порог: % руб. | Фактическая цена билета: % руб. | Отклонение: % руб.',lim,cost,delta; END; $$;`,
 {messages:true,must:['DO','DECLARE','ticket[.]price *% *TYPE','INTO']}),
 task('rate','ЛР 2.6 · № 7','Индексация тарифа',
 'Прочитай base_rate билета 10051. В цикле увеличивай тариф на 15% с округлением до копеек на каждом шаге, пока он не станет строго больше 25000.00. Для каждого этапа напечатай строку, затем итог. Нумерация с 1.\nЭтап № [номер] | Расчетный тариф: [цена] руб.\nДля превышения порога 25000.00 руб. потребовалось этапов: [число]',
 `DO $$ DECLARE x numeric; i int:=0; BEGIN SELECT base_rate INTO x FROM ticket WHERE ticket_id=10051;
 WHILE x<=25000 LOOP x:=round(x*1.15,2); i:=i+1;
 RAISE NOTICE 'Этап № % | Расчетный тариф: % руб.',i,x; END LOOP;
 RAISE NOTICE 'Для превышения порога 25000.00 руб. потребовалось этапов: %',i; END; $$;`,
 {messages:true,must:['DO','LOOP','base_rate']}),
 task('load','ЛР 2.6 · № 5','Заполняемость борта',
 'Рассчитай отношение числа выданных талонов к числу кресел назначенного самолёта в процентах для вылетов 26072501 и 26082401 в этом порядке. Ветвись по точному значению, вывод округли до сотых. Два сообщения по шаблону:\nРейс: [id] | Загрузка: [число]% | Рекомендация: [текст]\nМенее 30% — «Критически низкая загрузка: рассмотреть замену самолета на меньшую вместимость».\nОт 30% до 75% включительно — «Умеренная загрузка: рейс выполняется в штатном режиме».\nВыше — «Высокая загрузка: рассмотреть увеличение частоты рейсов на направлении».',
 `DO $$ DECLARE id int; occ numeric; msg text; BEGIN
 FOREACH id IN ARRAY ARRAY[26072501,26082401] LOOP
 occ:=100.0*(SELECT count(*) FROM boarding JOIN ticket USING(ticket_id) WHERE flight_id=id)/
 (SELECT count(*) FROM seat JOIN flight USING(airplane_id) WHERE flight_id=id);
 IF occ<30 THEN msg:='Критически низкая загрузка: рассмотреть замену самолета на меньшую вместимость';
 ELSIF occ<=75 THEN msg:='Умеренная загрузка: рейс выполняется в штатном режиме';
 ELSE msg:='Высокая загрузка: рассмотреть увеличение частоты рейсов на направлении'; END IF;
 RAISE NOTICE 'Рейс: % | Загрузка: % | Рекомендация: %',id,round(occ,2)::text||'%',msg;
 END LOOP;END;$$;`,
 {messages:true,must:['DO','IF|CASE','boarding','seat']}),
 task('bag','ЛР 2.6 · № 6','Багаж с учётом срока покупки',
 'Обработай билеты 10011, 10191, 10071 по порядку. Сохрани days_before_flight в переменную. Через процедурный CASE назначь багаж: от 60 дней — 1000, от 30 до 59 — 1800, иначе 2500. Запиши тариф в baggage_price, прибавь его к price. Для каждого билета выведи:\nБилет № [id] | Добавлен багаж: [тариф] руб. | Новая итоговая цена: [цена] руб.',
 `DO $$ DECLARE k int; d int; fee numeric; total numeric; BEGIN
 FOREACH k IN ARRAY ARRAY[10011,10191,10071] LOOP
 SELECT days_before_flight INTO d FROM ticket WHERE ticket_id=k;
 CASE WHEN d>=60 THEN fee:=1000; WHEN d>=30 THEN fee:=1800; ELSE fee:=2500; END CASE;
 UPDATE ticket SET baggage_price=fee,price=price+fee WHERE ticket_id=k RETURNING price INTO total;
 RAISE NOTICE 'Билет № % | Добавлен багаж: % руб. | Новая итоговая цена: % руб.',k,fee,total;
 END LOOP;END;$$;`,
 {messages:true,must:['DO','END CASE','days_before_flight','INTO','UPDATE'],probe:ticketState}),
 task('promo','ЛР 2.6 · № 8','Бюджет на июльские бонусы',
 'Циклом FOR по результату запроса перебери билеты на вылеты июля 2026 от дорогих к дешёвым, при равенстве сначала меньший ticket_id. Если service_price заполнено, сообщи о пропуске и выполни CONTINUE. Иначе поставь service_price 1000, не меняя price. Веди счёт расходов и для каждого начисления сообщи номер билета и потраченную к этому моменту сумму. При расходе 3000 выйди через EXIT. Последним сообщением объяви закрытие акции и укажи расход. Текст свободный.',
 `DO $$ DECLARE r record; spent int:=0; BEGIN
 FOR r IN SELECT t.* FROM ticket t JOIN flight f USING(flight_id)
 WHERE f.scheduled_departure>=DATE '2026-07-01' AND f.scheduled_departure<DATE '2026-08-01'
 ORDER BY price DESC,ticket_id LOOP
 IF r.service_price IS NOT NULL THEN RAISE NOTICE 'Пропуск %',r.ticket_id; CONTINUE; END IF;
 UPDATE ticket SET service_price=1000 WHERE ticket_id=r.ticket_id;
 spent:=spent+1000; RAISE NOTICE 'Начисление % / %',r.ticket_id,spent;
 EXIT WHEN spent=3000; END LOOP;
 RAISE NOTICE 'Акция закрыта %',spent;END;$$;`,
 {messages:'promo',must:['FOR','CONTINUE','EXIT','UPDATE','ORDER BY'],probe:ticketState}),
 task('returns','ЛР 2.6 · № 9','Реестр возвратов',
 'Собери идентификаторы билетов вылета 26091001 по возрастанию в целочисленный массив функцией ARRAY_AGG. В FOREACH получай для каждого билета имя пассажира и цену. Накапливай сумму. Сначала покажи сообщение по каждому билету, затем общий итог.\nВозврат по билету № [id] | Пассажир: [имя] | Сумма: [цена] руб.\nОбщая сумма возвратов по вылету 26091001: [итог] руб.',
 `DO $$ DECLARE ids int[]; k int; person text; cost numeric; total numeric:=0; BEGIN
 SELECT array_agg(ticket_id ORDER BY ticket_id) INTO ids FROM ticket WHERE flight_id=26091001;
 FOREACH k IN ARRAY ids LOOP
 SELECT full_name,price INTO person,cost FROM passenger JOIN ticket USING(passenger_id) WHERE ticket_id=k;
 total:=total+cost;
 RAISE NOTICE 'Возврат по билету № % | Пассажир: % | Сумма: % руб.',k,person,cost;
 END LOOP;
 RAISE NOTICE 'Общая сумма возвратов по вылету 26091001: % руб.',total;END;$$;`,
 {messages:true,must:['DO','ARRAY_AGG','FOREACH','passenger']})
];
const period=name=>`CREATE FUNCTION ${name}(start_date date DEFAULT DATE '2026-07-01',end_date date DEFAULT DATE '2026-09-30')
RETURNS TABLE(flight_id int,route_no varchar,scheduled_departure timestamp) LANGUAGE SQL AS $$
 SELECT f.flight_id,r.route_no,f.scheduled_departure FROM flight f JOIN route r USING(route_id)
 WHERE f.scheduled_departure>=start_date AND f.scheduled_departure<end_date+1 $$;
 SELECT * FROM ${name}();
 SELECT * FROM ${name}(start_date => DATE '2026-11-01',end_date => DATE '2026-11-30');`;
function periodTask(name,source,title){
 return task(name,source,title,
  `Создай табличную функцию ${name} на SQL. Необязательные параметры start_date и end_date типа date по умолчанию охватывают 01.07.2026–30.09.2026. По flight и route верни flight_id integer, route_no varchar, scheduled_departure timestamp. Обе граничные даты включены целиком. Выполни два вызова — без аргументов и по именам обоих параметров за 1–30 ноября 2026.`,
  period(name),{labels:true,must:['LANGUAGE SQL','start_date *(=>|:=)','end_date *(=>|:=)'],
   probe:`SELECT * FROM ${name}(end_date=>DATE '2026-07-01');
   SELECT * FROM ${name}(DATE '2026-11-30',DATE '2026-11-30');
   SELECT * FROM ${name}(DATE '2026-10-01',DATE '2026-10-31');`});
}
const admission=`CREATE PROCEDURE sp_register_passenger(IN tid int,OUT status_msg text)
 LANGUAGE plpgsql AS $$
 DECLARE f_id int; a_id int; s_id int; label text; n int; bid int; ts timestamp:=LOCALTIMESTAMP;
 BEGIN
 LOCK TABLE boarding IN SHARE ROW EXCLUSIVE MODE;
 IF EXISTS(SELECT 1 FROM boarding WHERE ticket_id=tid) THEN
 status_msg:='Ошибка: посадочный талон уже оформлен'; RETURN; END IF;
 SELECT flight_id,airplane_id INTO f_id,a_id FROM ticket JOIN flight USING(flight_id) WHERE ticket_id=tid;
 IF EXISTS(SELECT 1 FROM history WHERE flight_id=f_id AND status_name='Отменен') THEN
 status_msg:='Ошибка: рейс отменен, регистрация невозможна'; RETURN; END IF;
 SELECT s.seat_id,s.seat_no INTO s_id,label FROM seat s WHERE s.airplane_id=a_id AND s.fare_conditions='Эконом'
 AND NOT EXISTS(SELECT 1 FROM boarding b JOIN ticket t USING(ticket_id) WHERE b.seat_id=s.seat_id AND t.flight_id=f_id)
 ORDER BY substring(s.seat_no FROM '^[0-9]+')::int,s.seat_no LIMIT 1;
 SELECT COALESCE(MAX(boarding_id),0)+1, COALESCE(MAX(boarding_no) FILTER(WHERE flight_id=f_id),0)+1
 INTO bid,n FROM boarding JOIN ticket USING(ticket_id);
 INSERT INTO boarding VALUES(bid,tid,s_id,n,ts);
 status_msg:=format('Регистрация успешно завершена в %s. Посадочный талон № %s, место %s',ts,n,label);
 END;$$;
 CALL sp_register_passenger(10011,NULL);
 CALL sp_register_passenger(10041,NULL);
 CALL sp_register_passenger(10191,NULL);`;
export const final27=[
 task('speed','ЛР 2.7 · № 1','Средняя скорость',
 'Создай SQL-функцию fn_calc_avg_speed(dist_km integer, dur_min integer). Верни скорость в км/ч, округлённую до целого, тип integer. Затем вызови её для каждого маршрута. Покажи route_no, distance_km, duration_min и скорость в этом порядке.',
 `CREATE FUNCTION fn_calc_avg_speed(dist_km int,dur_min int) RETURNS int LANGUAGE SQL AS $$
 SELECT round(dist_km*60.0/dur_min)::int $$;
 SELECT route_no,distance_km,duration_min,fn_calc_avg_speed(distance_km,duration_min) FROM route;`,
 {must:['LANGUAGE SQL','fn_calc_avg_speed@2'],probe:'SELECT fn_calc_avg_speed(100,49),fn_calc_avg_speed(57,32),fn_calc_avg_speed(7,61)'}),
 task('duration','ЛР 2.7 · № 3','Корректировка длительности',
 'Создай SQL-функцию fn_adjust_route_duration(target_route_id integer, extra_min integer) без возвращаемого значения. Увеличь duration_min только у заданного маршрута на переданное число минут. Вызови её для 11231101 и 25 минут. Затем покажи обновлённую строку route со всеми её полями.',
 `CREATE FUNCTION fn_adjust_route_duration(target_route_id int,extra_min int) RETURNS void LANGUAGE SQL AS $$
 UPDATE route SET duration_min=duration_min+extra_min WHERE route_id=target_route_id $$;
 SELECT fn_adjust_route_duration(11231101,25); SELECT * FROM route WHERE route_id=11231101;`,
 {must:['LANGUAGE SQL','RETURNS void','fn_adjust_route_duration@2'],probe:'SELECT * FROM route;SELECT fn_adjust_route_duration(11113101,7);SELECT * FROM route'}),
 task('delay','ЛР 2.7 · № 2','История задержек',
 'Создай PL/pgSQL-функцию fn_check_flight_delay(target_flight_id integer). Посчитай события «Задержан» для вылета в history. Верни text «Была задержка», если такие записи есть, иначе «Без задержек». Вызови её по всем вылетам и выведи flight_id, scheduled_departure и полученную метку.',
 `CREATE FUNCTION fn_check_flight_delay(target_flight_id int) RETURNS text LANGUAGE plpgsql AS $$
 DECLARE n bigint; BEGIN SELECT COUNT(*) INTO n FROM history WHERE flight_id=target_flight_id AND status_name='Задержан';
 IF n>0 THEN RETURN 'Была задержка'; END IF; RETURN 'Без задержек'; END; $$;
 SELECT flight_id,scheduled_departure,fn_check_flight_delay(flight_id) FROM flight;`,
 {must:['LANGUAGE plpgsql','COUNT','fn_check_flight_delay@2'],probe:'SELECT flight_id,fn_check_flight_delay(flight_id) FROM flight'}),
 task('age','ЛР 2.7 · № 6','Возраст пассажиров',
 'Создай fn_get_passengers_by_category(category text). Верни таблицу с полями full_name varchar, birth_date date, age_years integer для указанной категории. Возраст — число полных лет на текущую дату. Покажи вызов для категории «Студент».',
 `CREATE FUNCTION fn_get_passengers_by_category(category text) RETURNS TABLE(full_name varchar,birth_date date,age_years int) LANGUAGE SQL AS $$
 SELECT full_name,birth_date,EXTRACT(year FROM AGE(CURRENT_DATE,birth_date))::int FROM passenger WHERE category_name=$1 $$;
 SELECT * FROM fn_get_passengers_by_category('Студент');`,
 {labels:true,must:['fn_get_passengers_by_category@2'],probe:"SELECT * FROM fn_get_passengers_by_category('Взрослый'); SELECT * FROM fn_get_passengers_by_category('Нет')"}),
 task('fleet','ЛР 2.7 · № 4','Компоновка салона',
 'Создай fn_get_fleet_seats(brand text). По таблицам airplane и seat выведи количество мест каждого класса по каждой модели заданного производителя. Таблица результата — model varchar, fare_conditions varchar, seat_count bigint. Вызови функцию для Airbus.',
 `CREATE FUNCTION fn_get_fleet_seats(brand text) RETURNS TABLE(model varchar,fare_conditions varchar,seat_count bigint) LANGUAGE SQL AS $$
 SELECT a.model,s.fare_conditions,COUNT(*) FROM airplane a JOIN seat s USING(airplane_id) WHERE a.brand=$1 GROUP BY a.model,s.fare_conditions $$;
 SELECT * FROM fn_get_fleet_seats('Airbus');`,
 {labels:true,must:['fn_get_fleet_seats@2'],probe:"SELECT * FROM fn_get_fleet_seats('Boeing');SELECT * FROM fn_get_fleet_seats('Нет')"}),
 periodTask('fn_get_flights_in_period','ЛР 2.7 · № 5','Вылеты за период'),
 task('bill','ЛР 2.7 · № 7','Закрытие чека',
 'Создай процедуру sp_finalize_booking_receipt с входным номером брони integer и выходной суммой numeric. Сложи цены всех билетов этой брони. Запиши значение в booking.total_amount и верни его через OUT. Для пустой брони сумма равна 0. Вызови процедуру для 1004 и последним запросом покажи booking_id, total_amount этой брони.',
 `CREATE PROCEDURE sp_finalize_booking_receipt(IN id int,OUT amount numeric) LANGUAGE plpgsql AS $$
 BEGIN SELECT COALESCE(SUM(price),0) INTO amount FROM ticket WHERE booking_id=id;
 UPDATE booking SET total_amount=amount WHERE booking_id=id; END;$$;
 CALL sp_finalize_booking_receipt(1004,NULL);
 SELECT booking_id,total_amount FROM booking WHERE booking_id=1004;`,
 {must:['CALL','OUT'],probe:'SELECT * FROM booking;CALL sp_finalize_booking_receipt(1020,NULL);CALL sp_finalize_booking_receipt(1001,NULL);SELECT * FROM booking'}),
 task('boarding','ЛР 2.7 · № 8','Регистрация на рейс',
 'Напиши процедуру sp_register_passenger с входным номером билета integer и выходом status_msg text.\n1. Если талон уже есть, верни «Ошибка: посадочный талон уже оформлен».\n2. Если в журнале вылета есть статус «Отменен», верни «Ошибка: рейс отменен, регистрация невозможна». При отказе ничего не добавляй.\n3. Иначе выбери на назначенном самолёте первое свободное на этом вылете место «Эконом» по номеру ряда и букве. Запиши новый талон с текущим временем, следующим общим boarding_id и следующим boarding_no в рамках вылета. Нумерация с 1.\nОтвет — «Регистрация успешно завершена в [дата и время]. Посадочный талон № [номер], место [кресло]».\nВыполни последовательно три вызова для 10011, 10041, 10191.',
 admission,{must:['CALL@3','OUT'],registration:true,probe:`CALL sp_register_passenger(10191,NULL);
 SELECT boarding_id,ticket_id,seat_id,boarding_no,CASE WHEN ticket_id=10191 THEN registration_time BETWEEN LOCALTIMESTAMP-INTERVAL '2 minutes' AND LOCALTIMESTAMP+INTERVAL '2 minutes' ELSE registration_time IS NOT NULL END FROM boarding`})
];
export const defensePeriod=periodTask('fn_exam_flights_between','Задание с фото','Расписание из билета');
const yearly=`CREATE VIEW yearly_receipts AS
 SELECT EXTRACT(YEAR FROM paid_on)::int AS payment_year, COUNT(*) AS payment_count,
 SUM(federal_fee) AS federal_total,SUM(regional_fee) AS regional_total,SUM(federal_fee+regional_fee) AS grand_total
 FROM payment GROUP BY 1;`;
const report={check:'order',labels:true,must:['ORDER BY']};
export const finalRgz=[
 task('paid','РГЗ · запрос 6','Статус оплаты',
 'По действиям 2026 года начиная с 1 марта выведи registry_no, act_status, payment_status («Оплачено» или «Нет оплаты») и total — сумму двух сборов. Без платежа оставь total равным NULL. Упорядочь по номеру реестра.',
 `SELECT registry_no,act_status,CASE WHEN payment_id IS NULL THEN 'Нет оплаты' ELSE 'Оплачено' END AS payment_status,
 federal_fee+regional_fee AS total FROM notarial_act LEFT JOIN payment USING(act_id)
 WHERE registry_year=2026 AND act_date>=DATE '2026-03-01' ORDER BY registry_no;`,report),
 task('registry','РГЗ · запрос 1','Срез реестра',
 'Выведи registry_no, act_date, type_name за февраль и март 2026 включительно. Оставь действия, у которых вид начинается с «Удостоверение» либо указано наследственное дело. Исключи отменённые действия. Сортировка по дате и номеру.',
 `SELECT registry_no,act_date,type_name FROM notarial_act JOIN act_type USING(type_id)
 WHERE act_date BETWEEN DATE '2026-02-01' AND DATE '2026-03-31' AND
 (type_name LIKE 'Удостоверение%' OR case_no IS NOT NULL) AND act_status<>'Отменено' ORDER BY act_date,registry_no;`,report),
 task('receipt','РГЗ · запрос 2','Журнал в тысячах рублей',
 'Для оплаченных действий 2026 года видов 2 и 4 выведи registry_no, дату действия в формате ДД.ММ.ГГГГ AS act_day, номер и год через / AS registry_code, сумму сборов в тысячах с округлением до сотых AS total_thousands. Сначала крупные суммы, при равенстве меньший номер.',
 `SELECT registry_no,to_char(act_date,'DD.MM.YYYY') AS act_day,concat_ws('/',registry_no,registry_year) AS registry_code,
 round((federal_fee+regional_fee)/1000,2) AS total_thousands FROM notarial_act JOIN payment USING(act_id)
 WHERE registry_year=2026 AND type_id IN (2,4) ORDER BY total_thousands DESC,registry_no;`,report),
 task('fees','РГЗ · запрос 4','Сводка по видам действий',
 'Для каждого вида с двумя и более платежами выведи type_name, число платежей payment_count, сумму total, средний сбор avg_fee с округлением до сотых, минимум min_fee и максимум max_fee. Сбор включает обе части. Сортировка по убыванию total, затем по type_id.',
 `SELECT type_name,COUNT(*) AS payment_count,SUM(federal_fee+regional_fee) AS total,
 ROUND(AVG(federal_fee+regional_fee),2) AS avg_fee,MIN(federal_fee+regional_fee) AS min_fee,MAX(federal_fee+regional_fee) AS max_fee
 FROM payment JOIN notarial_act USING(act_id) JOIN act_type USING(type_id) GROUP BY type_id,type_name
 HAVING COUNT(*)>=2 ORDER BY total DESC,type_id;`,report),
 task('clients','РГЗ · запрос 3','Клиенты с крупными платежами',
 'Найди клиентов, которые участвовали хотя бы в одном действии с полным сбором выше среднего по всем платежам конторы. Выведи client_name по одному разу на клиента в порядке client_id.',
 `SELECT c.client_name FROM client c WHERE EXISTS (SELECT 1 FROM act_party p JOIN payment f USING(act_id)
 WHERE p.client_id=c.client_id AND f.federal_fee+f.regional_fee>(SELECT AVG(federal_fee+regional_fee) FROM payment)) ORDER BY c.client_id;`,report),
 task('years','РГЗ · представление 2','Поступления по году оплаты',
 'Создай yearly_receipts по году фактической оплаты. Поля — целый payment_year, число платежей payment_count, суммы федеральных и региональных сборов federal_total и regional_total и общий сбор grand_total. Выведи все поля по возрастанию года.',
 yearly+' SELECT * FROM yearly_receipts ORDER BY payment_year;', {...report,probe:'SELECT * FROM yearly_receipts',must:['VIEW','ORDER BY']}),
 task('estate','РГЗ · представление 1','Наследственные дела',
 'Создай estate_case_summary для всех дел. Выведи case_no, case_status, full_name нотариуса и число действий по делу act_count. Дела без действий имеют число 0. Прочитай из представления все поля по порядку case_no.',
 `CREATE VIEW estate_case_summary AS SELECT e.case_no,e.case_status,n.full_name,COUNT(a.act_id) AS act_count
 FROM estate_case e JOIN notary n ON n.notary_id=e.notary_id
 LEFT JOIN notarial_act a ON a.case_no=e.case_no AND e.notary_id=a.notary_id
 GROUP BY e.case_no,e.case_status,n.full_name;
 SELECT * FROM estate_case_summary ORDER BY case_no;`,{...report,probe:'SELECT * FROM estate_case_summary',must:['VIEW','ORDER BY']}),
 task('code','РГЗ · функция 2','Оплата по номеру реестра',
 'Создай SQL-функцию act_payment_total(p_year integer, p_no integer), возвращающую numeric. Найди сумму двух сборов по году регистрации и номеру. Если платежа нет, верни NULL. Покажи в одной строке три вызова по порядку для пар (2025,1), (2026,1), (2026,8).',
 `CREATE FUNCTION act_payment_total(p_year int,p_no int) RETURNS numeric LANGUAGE SQL AS $$
 SELECT federal_fee+regional_fee FROM notarial_act JOIN payment USING(act_id)
 WHERE registry_year=$1 AND registry_no=$2 $$;
 SELECT act_payment_total(2025,1),act_payment_total(2026,1),act_payment_total(2026,8);`,
 {must:['LANGUAGE SQL','act_payment_total@4'],probe:'SELECT act_payment_total(2025,4),act_payment_total(2026,7),act_payment_total(2010,1)'}),
 task('rating','РГЗ · запрос 5','Рейтинг нотариусов',
 'Для каждой пары «год регистрации и нотариус» с платежами получи общий сбор. Выведи registry_year, full_name, total и место place от наибольшей суммы внутри года. Совпадающие суммы делят место, следующее место с пропуском. Используй CTE и оконную функцию. Сортируй по году, месту и notary_id.',
 `WITH fees AS (SELECT registry_year,notary_id,SUM(federal_fee+regional_fee) AS total FROM notarial_act
 JOIN payment USING(act_id) GROUP BY registry_year,notary_id)
 SELECT registry_year,full_name,total,RANK() OVER(PARTITION BY registry_year ORDER BY total DESC) AS place
 FROM fees JOIN notary USING(notary_id) ORDER BY registry_year,place,notary_id;`,
 {...report,must:['WITH','OVER','ORDER BY']}),
 task('cash','РГЗ · функция 1','Итог кассы за год',
 'Доступно представление yearly_receipts(payment_year, payment_count, federal_total, regional_total, grand_total). Создай PL/pgSQL-функцию yearly_receipt_total(p_year integer) с годом 2026 по умолчанию. Верни numeric — общий сбор за год из представления или 0 при отсутствии строк. Для NULL и неположительного года вызови исключение «Укажите положительный год». В одной строке покажи вызовы без аргументов и за 2025.',
 `CREATE FUNCTION yearly_receipt_total(p_year integer DEFAULT 2026) RETURNS numeric LANGUAGE plpgsql AS $$
 BEGIN IF p_year IS NULL OR p_year<1 THEN RAISE EXCEPTION 'Укажите положительный год'; END IF;
 RETURN (SELECT COALESCE(SUM(grand_total),0) FROM yearly_receipts WHERE payment_year=p_year); END;$$;
 SELECT yearly_receipt_total(),yearly_receipt_total(2025);`,
 {before:yearly,must:['plpgsql','yearly_receipts','yearly_receipt_total@3'],probe:`DO $$ DECLARE y int; BEGIN
 FOREACH y IN ARRAY ARRAY[NULL,0,-1] LOOP BEGIN PERFORM yearly_receipt_total(y);
 RAISE check_violation; EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'Укажите положительный год' THEN RAISE check_violation; END IF; END; END LOOP;
 END;$$; SELECT yearly_receipt_total(1999),yearly_receipt_total(2026);`})
];
