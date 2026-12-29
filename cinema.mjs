import {step,mix,ordered} from './lessons.mjs';
import {task} from './defense.mjs';
const a='База кинотеатра',b='Сложные отчёты',c='Программные объекты';
export const cinema=[
 step(a,'Прочитай связи в новой базе',
 'Это репетиция по билетам с базой Exam. Поля учебной схемы перечислены в «Таблицах». В director хранится режиссёр, в film — его фильмы. На фильм бывает несколько покупок purchase. По одной покупке зритель может посмотреть фильм несколько раз — это строки viewing.',
 `SELECT d.full_name,f.title
FROM director d JOIN film f USING(director_id);`,
 'USING объединяет строки по указанному полю с одинаковым именем. У одного режиссёра в результате несколько фильмов.',
 'Покажи название фильма и дату каждой покупки. Порядок по purchase_id.',
 `SELECT f.title,p.bought_on FROM film f
JOIN purchase p USING(‹film_id›)
ORDER BY ‹p.purchase_id›;`,
 'Связь фильма с покупкой идёт по film_id. Не путай её с номером самой покупки.',
 'Повторяющиеся названия здесь нормальны. Одна строка соответствует одной покупке.',ordered),
 step(a,'Различай покупку и просмотр',
 'LEFT JOIN не теряет фильмы без покупок. Подключение просмотров размножит строку покупки, если по ней смотрели несколько раз. COUNT(DISTINCT p.purchase_id) считает разные номера, а COUNT(v.view_id) — все непустые просмотры.',
 `SELECT f.title, p.purchase_id, v.view_id
FROM film f LEFT JOIN purchase p USING(film_id)
LEFT JOIN viewing v USING(purchase_id)
ORDER BY f.film_id,p.purchase_id;`,
 'Посмотри на покупку 2. У неё две строки, но покупка всё равно одна.',
 'Посчитай для каждого фильма число разных покупок и число просмотров. Сохрани фильмы с нулями.',
 `SELECT f.title, ‹COUNT(DISTINCT p.purchase_id)› AS buys,
 ‹COUNT(v.view_id)› AS watches
FROM film f LEFT JOIN purchase p USING(film_id)
LEFT JOIN viewing v USING(purchase_id)
GROUP BY f.film_id,f.title;`,
 'COUNT(*) даст 1 даже фильму без событий. Укажи конкретные поля, которые хочешь посчитать.',
 'Теперь можно отдельно задать порог просмотров и вывести число покупок.'),
 step(b,'Отбери режиссёров без потери фильмов',
 'Сначала получи идентификаторы режиссёров с нужным количеством работ. Затем используй IN, чтобы показать каждую картину таких режиссёров. HAVING применяется к группам, WHERE — к строкам.',
 'SELECT director_id FROM film GROUP BY director_id HAVING COUNT(*) >= 2;',
 'Этот запрос знает подходящие номера, но ещё не содержит названий.',
 'Выведи title фильмов тех режиссёров, которые сняли три и более картины.',
 `SELECT title FROM film WHERE director_id IN (
  SELECT director_id FROM film
  ‹GROUP BY director_id HAVING COUNT(*)>=3›
);`,
 'Группировать нужно до проверки количества, по директору, внутри подзапроса.',
 'Снаружи сохраняются отдельные названия фильмов.'),
 step(b,'Получи первую дату',
 'MIN возвращает самую раннюю дату. Вычитание date из date даёт целое число суток. При отсутствии просмотра MIN(watched_on) вернёт NULL. Разность с неизвестным значением тоже будет NULL.',
 `SELECT film_id,MIN(bought_on) AS first_day
FROM purchase GROUP BY film_id;`,
 'У одного фильма может быть несколько покупок в разные дни. Здесь осталась самая ранняя.',
 'По каждому номеру покупки с просмотрами верни purchase_id и задержку days до первого просмотра.',
 `SELECT p.purchase_id, ‹MIN(v.watched_on) - p.bought_on› AS days
FROM purchase p JOIN viewing v USING(purchase_id)
GROUP BY p.purchase_id,p.bought_on;`,
 'Сначала найди минимальную дату просмотра, затем вычти дату покупки.',
 'У одного просмотра задержка считается так же, как у нескольких.'),
 mix(b,'Практика · Сводка покупателя',
 'CREATE VIEW имя AS перед запросом сохраняет его как представление. Для чтения поставь после точки с запятой отдельный SELECT.',
 'Создай v_clients со столбцами customer_id, movies — число разных купленных фильмов, first_day — день первой покупки. Выведи из него покупателей с двумя или более фильмами по номеру клиента.',
 `CREATE VIEW v_clients AS
SELECT customer_id,COUNT(DISTINCT film_id) AS movies,MIN(bought_on) AS first_day
FROM purchase GROUP BY customer_id;
SELECT * FROM v_clients WHERE movies>=2 ORDER BY customer_id;`,
 'Внутри представления нужны все покупатели. Отбор и порядок применяются снаружи.',
 'Фильтровать готовый столбец movies можно в WHERE.',{...ordered,probe:'SELECT * FROM v_clients'}),
 step(c,'Верни отчёт из функции',
 'У функции с несколькими строками указывают RETURNS TABLE(имя тип, …). Типы идут в том же порядке, что значения SELECT. COUNT возвращает bigint. $1 — первый параметр. Вызов такой функции ставится в FROM.',
 `CREATE FUNCTION studio_films(text)
RETURNS TABLE(title text) LANGUAGE SQL AS $$
 SELECT f.title FROM film f WHERE f.studio=$1
$$;
SELECT * FROM studio_films('Север');`,
 'Одна студия может быть связана с несколькими фильмами.',
 'Установи типы полей и отфильтруй группы по минимальному числу картин, переданному как параметр.',
 `CREATE FUNCTION directors(integer)
RETURNS TABLE(‹director_id integer,n bigint›)
LANGUAGE SQL AS $$
 SELECT f.director_id,COUNT(*) FROM film f
 GROUP BY f.director_id HAVING ‹COUNT(*) >= $1›
$$;
SELECT * FROM directors(2);`,
 'Номер — целое, количество строк — bigint. Порог задаётся первым аргументом.',
 'Функция допускает другой минимум без изменения тела.',{probe:'SELECT * FROM directors(1); SELECT * FROM directors(3)'}),
 step(c,'Не добавляй повтор',
  'Процедуру создают через CREATE PROCEDURE. В теле на plpgsql блок BEGIN … END; выполняет команды по порядку. IF EXISTS проверяет наличие строки, RAISE EXCEPTION прерывает выполнение при ошибке. Только после проверки делай INSERT INTO … VALUES. Для запуска используется CALL.',
  `CREATE PROCEDURE add_director(id integer,n text)
LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM director WHERE full_name=n) THEN
   RAISE EXCEPTION 'Повтор';
 END IF;
 INSERT INTO director VALUES(id,n);
END;
$$;
CALL add_director(4,'Анна Ясная');
SELECT * FROM director;`,
  'Автоматически выдаваемый идентификатор в film можно опустить, если перечислить остальные поля. В director номер нужен явно.',
  'Запрети дублировать просмотр одной покупки в тот же день. Дополни проверку обеих частей.',
  `CREATE PROCEDURE watch(pid integer,d date)
LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM viewing
   WHERE ‹purchase_id=pid AND watched_on=d›) THEN
   RAISE EXCEPTION 'Повтор';
 END IF;
 INSERT INTO viewing(purchase_id,watched_on) VALUES(pid,d);
END;
$$;
CALL watch(3,DATE '2026-03-05');
SELECT purchase_id,watched_on FROM viewing;`,
  'Проверь равенство номера и равенство даты одновременно через AND.',
  'При повторе с другой датой запрос остаётся допустимым.',{probe:`DO $$ BEGIN BEGIN CALL watch(3,DATE '2026-03-05'); EXCEPTION WHEN raise_exception THEN RETURN; END; RAISE check_violation; END;$$; SELECT COUNT(*) FROM viewing`}),
 mix(c,'Практика · Изменение студии',
  'Собери процедуру целиком. NOT EXISTS помогает поставить условие отказа первым.',
  'Напиши change_studio(id integer, new_name text). Для неизвестного film_id выдай исключение, иначе замени studio на новое имя. Вызови её для 2 и «Горизонт». После этого выведи film_id и studio обновлённого фильма.',
  `CREATE PROCEDURE change_studio(id integer,new_name text)
LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM film WHERE film_id=id) THEN
   RAISE EXCEPTION 'Нет фильма';
 END IF;
 UPDATE film SET studio=new_name WHERE film_id=id;
END;
$$;
CALL change_studio(2,'Горизонт');
SELECT film_id,studio FROM film WHERE film_id=2;`,
  'После проверки измени ровно одну строку через UPDATE. В CALL передай номер и текст в одинарных кавычках.',
  'При проверке выполняется ещё один вызов на другой записи.',
  {probe:"CALL change_studio(3,'Луч'); DO $$ BEGIN BEGIN CALL change_studio(-1,'Луч'); EXCEPTION WHEN raise_exception THEN RETURN; END; RAISE check_violation; END;$$; SELECT * FROM film"})
];
export const cinemaTests=[
 task('directors','Билет 22 · учебная схема','Режиссёры и покупки',
 'Для режиссёров, снявших не менее двух фильмов из каталога, покажи full_name, title и число покупок каждого фильма purchase_count. Сохрани непроданные фильмы. Отсортируй по названию.',
 `SELECT full_name,title,COUNT(purchase_id) AS purchase_count FROM film JOIN director USING(director_id)
 LEFT JOIN purchase USING(film_id) WHERE director_id IN (SELECT director_id FROM film GROUP BY director_id HAVING COUNT(*)>=2)
 GROUP BY full_name,film_id,title ORDER BY title;`,{labels:true,check:'order',must:['ORDER BY']}),
 task('first','Билет 5 · учебная схема','От покупки до просмотра',
 'Создай представление v_first для всех фильмов, даже если покупок или просмотров ещё не было. Поля по порядку — title, genre, дата первой покупки first_buy, первого просмотра first_watch и число дней между ними wait_days. При отсутствии даты оставь NULL. Выведи все поля представления.',
 `CREATE VIEW v_first AS SELECT title,genre,MIN(bought_on) AS first_buy,MIN(watched_on) AS first_watch,
 MIN(watched_on)-MIN(bought_on) AS wait_days FROM film LEFT JOIN purchase USING(film_id) LEFT JOIN viewing USING(purchase_id)
 GROUP BY film_id,title,genre; SELECT * FROM v_first;`,
 {labels:true,probe:'SELECT * FROM v_first',must:['VIEW']}),
 task('popular','Билет 11 · учебная схема','Фильмы с повторными просмотрами',
 'Создай v_popular для фильмов с двумя и более просмотрами. Покажи title, studio, genre и общее число покупок фильма purchase_count, в том числе без просмотров. Выведи содержимое представления.',
 `CREATE VIEW v_popular AS SELECT title,studio,genre,COUNT(DISTINCT purchase_id) AS purchase_count FROM film
 JOIN purchase USING(film_id) LEFT JOIN viewing USING(purchase_id) GROUP BY film_id,title,studio,genre HAVING COUNT(view_id)>=2;
 SELECT * FROM v_popular;`,{labels:true,probe:'SELECT * FROM v_popular',must:['VIEW']}),
 task('report','Билет 1 · учебная схема','Параметрический отчёт',
 'Создай director_report(integer). Для режиссёров, снявших не менее переданного числа фильмов, верни по каждому фильму full_name text, title text, studio text, watch_count bigint. Включай фильмы с нулём просмотров. Покажи вызов с порогом 2.',
 `CREATE FUNCTION director_report(integer) RETURNS TABLE(full_name text,title text,studio text,watch_count bigint)
 LANGUAGE SQL AS $$ SELECT d.full_name,f.title,f.studio,COUNT(v.view_id) FROM film f JOIN director d USING(director_id)
 LEFT JOIN purchase p USING(film_id) LEFT JOIN viewing v USING(purchase_id)
 WHERE f.director_id IN(SELECT director_id FROM film GROUP BY director_id HAVING COUNT(*)>=$1)
 GROUP BY d.full_name,f.film_id,f.title,f.studio $$; SELECT * FROM director_report(2);`,
 {labels:true,must:['director_report@2'],probe:'SELECT * FROM director_report(1);SELECT * FROM director_report(3);SELECT * FROM director_report(12)'}),
 task('insert','Билет 4 · учебная схема','Пополнение каталога',
 'Создай процедуру add_film(text,text,integer,text,text,integer). Параметры по порядку — название, оригинальное название, год, студия, жанр, номер режиссёра. Если уже совпали название, оригинал, год и студия, выдай исключение. Иначе вставь фильм. Определение проверяется несколькими вызовами автоматически.',
 `CREATE PROCEDURE add_film(text,text,integer,text,text,integer) LANGUAGE plpgsql AS $$
 BEGIN IF EXISTS(SELECT 1 FROM film WHERE title=$1 AND original_title=$2 AND release_year=$3 AND studio=$4) THEN RAISE EXCEPTION 'Повтор'; END IF;
 INSERT INTO film(title,original_title,release_year,studio,genre,director_id) VALUES($1,$2,$3,$4,$5,$6); END;$$;`,
 {must:['PROCEDURE','EXCEPTION'],probe:`CALL add_film('Мост','Bridge',2023,'Север','Драма',1);
 CALL add_film('Мост','Crossing',2022,'Север','Драма',1);
 CALL add_film('Мост','Bridge',2022,'Луч','Драма',1);
 CALL add_film('Линия','Bridge',2022,'Север','Драма',1);
 DO $$ BEGIN BEGIN CALL add_film('Мост','Bridge',2022,'Север','Комедия',3);
 EXCEPTION WHEN raise_exception THEN RETURN; END; RAISE check_violation; END;$$;
 SELECT title,original_title,release_year,studio,genre,director_id FROM film;`})
];
