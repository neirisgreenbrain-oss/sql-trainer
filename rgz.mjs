import {step,mix,ordered} from './lessons.mjs';
const schema='Как устроена контора';
const queries='Выборка и отчёты';
const views='Представления и функции';
export const rgz=[
  step(schema,'Прочитай первую строку реестра',
  'Представь журнал, в котором каждая строка — одно нотариальное действие. В SQL такой журнал называется таблицей. Наша таблица называется notarial_act. Поле act_id хранит номер записи, act_date — дату. После SELECT укажи, что вывести, после FROM — откуда взять данные.',
  `SELECT act_id
FROM notarial_act
ORDER BY act_id
LIMIT 1;`,
  'Внизу одна ячейка. ORDER BY расположил записи по номеру, LIMIT 1 оставил первую. Точка с запятой завершила команду.',
  'Добавь к номеру записи дату действия act_date. Выбери пару полей или напиши их через запятую. Остальные строки уже готовы.',
  `SELECT ‹act_id, act_date›
FROM notarial_act
ORDER BY act_id
LIMIT 1;`,
  'Сначала напиши act_id, после него поставь запятую и укажи имя столбца даты.',
  'Количество строк не изменилось. В одной строке стало два столбца.',{labels:true,bank:['act_id, act_date','act_date','act_id, registry_no'],predict:'Сколько строк мы увидим?'}),
  step(schema,'Найди действие в реестре',
  'В конторе есть люди, действия и платежи. У каждой таблицы одна роль. В notarial_act каждая строка — одно действие. act_id — уникальный внутренний номер, первичный ключ. В реестре нумерация registry_no начинается заново каждый год. Поэтому для поиска по реестру нужны и год, и номер.',
  `SELECT act_id, registry_year, registry_no
FROM notarial_act
WHERE registry_no = 1;`,
  'SELECT перечисляет поля, FROM задаёт таблицу, WHERE оставляет подходящие строки. Видны два первых номера, но годы и act_id разные.',
  'Покажи act_id и дату act_date для действия № 1 за 2026 год. Соедини условия словом AND — оба должны выполниться.',
  `SELECT act_id, act_date FROM notarial_act
WHERE ‹registry_year = 2026 AND registry_no = 1›;`,
  'Для сравнения используй =. Напиши оба имени поля и оба числа.',
  'Связка год + номер уникальна. Другие таблицы ссылаются на один короткий act_id.'),
  step(schema,'Найди нотариуса по ключу',
  'У каждой строки в notary есть уникальный notary_id. В notarial_act это внешний ключ — ссылка на существующего нотариуса. Один нотариус ведёт много действий. JOIN соединяет пары строк по общему условию после ON. Буквы a и n — краткие имена таблиц, точка уточняет источник поля.',
  `SELECT a.act_id, n.full_name
FROM notarial_act a
JOIN notary n ON n.notary_id = a.notary_id;`,
  'Имя одного нотариуса может встретиться много раз. У каждого действия при этом ровно одна строка.',
  'Присоедини справочник act_type по общему type_id, чтобы вывести вид каждого действия.',
  `SELECT a.act_id, t.type_name
FROM notarial_act a
JOIN act_type t ON ‹t.type_id = a.type_id›;`,
  'Вместо номера нотариуса на обеих сторонах укажи номер вида действия.',
  'Когда имя ключа совпадает, запись ON t.type_id = a.type_id можно сократить до USING (type_id).'),
  step(schema,'Разберись с участниками сделки',
  'Клиент участвует во многих действиях, а в одной сделке бывает несколько клиентов. Таблица act_party хранит по одной паре act_id и client_id вместе с ролью party_role. Такая связь называется «многие ко многим». Имя клиента хранится один раз в client.',
  `SELECT act_id, client_id, party_role
FROM act_party WHERE act_id = 1;`,
  'У действия 1 есть продавец и покупатель. Если добавить имя прямо в действие, одной ячейки для двух участников не хватит.',
  'Для действия 1 выведи имя каждого участника и роль. Упорядочь результат по номеру клиента по возрастанию.',
  `SELECT c.client_name, p.party_role
FROM act_party p
JOIN client c USING (‹client_id›)
WHERE p.act_id = 1
ORDER BY ‹p.client_id›;`,
  'В USING пишут общее поле один раз без префикса таблицы. ORDER BY переставляет выбранные строки.',
  'Роль относится к паре «человек и действие». В следующей сделке тот же клиент может быть покупателем.',ordered),
  step(schema,'Объясни ограничения в своей схеме',
  'PRIMARY KEY отличает строку от остальных. REFERENCES запрещает ссылку на несуществующую строку. UNIQUE не даёт повторить значение. В payment поле act_id одновременно ссылается на действие и уникально. Поэтому у действия либо одна оплата, либо ни одной. CHECK проверяет правило, например что сбор неотрицателен.',
  `SELECT act_id, federal_fee, regional_fee
FROM payment WHERE act_id = 1;`,
  'Для действия 1 найдётся один платёж. У действия 13 строки оплаты нет. Ноль рублей и отсутствие платежа — разные ситуации.',
  'Покажи сумму двух сборов для действия 1. Назови вычисленный столбец total через AS.',
  `SELECT ‹federal_fee + regional_fee AS total›
FROM payment WHERE act_id = 1;`,
  'Сложи оба поля через + и после AS дай имя результату.',
  'В результате 8 900 рублей. Денежные поля хранятся как numeric с двумя знаками после точки.'),
  step(schema,'Сохрани строки без оплаты',
  'JOIN оставляет только совпавшие пары. LEFT JOIN сохраняет всё из левой таблицы. Если платежа нет, справа появятся NULL — отсутствующие значения. Проверка пишется IS NULL. Выражение CASE WHEN условие THEN значение ELSE другое END выбирает подпись.',
  `SELECT a.act_id, p.payment_id
FROM notarial_act a
LEFT JOIN payment p ON p.act_id = a.act_id
WHERE p.payment_id IS NULL;`,
  'Видно действие 13. Обычный JOIN убрал бы его ещё до WHERE.',
  'Покажи все действия и отметку paid. Напиши «Нет» при отсутствии платежа и «Да» в остальных случаях.',
  `SELECT a.act_id,
  CASE WHEN ‹p.payment_id IS NULL› THEN 'Нет' ELSE 'Да' END AS paid
FROM notarial_act a
‹LEFT JOIN› payment p USING (act_id);`,
  'Оставь действия слева. Для проверки отсутствия смотри на идентификатор платежа.',
  'Если строка существует и оба сбора нулевые, это всё равно платёж. Проверять сумму вместо ключа нельзя.'),
  mix(schema,'Практика · Список для кассы',
  'Собери связь трёх таблиц. COALESCE(сумма,0) вернёт сумму, если она известна, и 0 при NULL.',
  'Выведи act_id, имя нотариуса full_name и income — сумму двух сборов или ноль. Оставь все действия. Отсортируй по act_id.',
  `SELECT a.act_id,n.full_name,COALESCE(p.federal_fee+p.regional_fee,0) AS income
FROM notarial_act a
JOIN notary n USING(notary_id)
LEFT JOIN payment p USING(act_id)
ORDER BY a.act_id;`,
  'Главная таблица — notarial_act. К нотариусу ведёт notary_id, к оплате — act_id. Сохрани действие без оплаты с помощью LEFT JOIN.',
  'У действия 13 должна остаться строка с доходом 0. На защите объясни, почему нельзя сделать оба соединения внутренними.',ordered),
  step(queries,'Объедини условия и даты',
  'BETWEEN включает обе границы. Для поля типа date этого достаточно. LIKE сравнивает со строковым шаблоном, % означает любой хвост. IN проверяет принадлежность списку. AND требует оба условия, OR — хотя бы одно. Скобки объединяют варианты. NOT меняет ответ на противоположный.',
  `SELECT type_id, type_name FROM act_type
WHERE type_name LIKE 'Удостоверение%';`,
  'Будут видны все названия с таким началом. Текст в SQL пишут в одинарных кавычках.',
  'Верни act_id за весь март 2026, только виды 2 или 5, исключая отменённые действия.',
  `SELECT act_id FROM notarial_act
WHERE act_date BETWEEN ‹DATE '2026-03-01' AND DATE '2026-03-31'›
  AND type_id ‹IN (2,5)›
  AND act_status <> 'Отменено';`,
  'После BETWEEN ставят даты через AND. Список для IN заключи в круглые скобки. <> означает «не равно».',
  'Если нужно условие «договор или дело», заключи весь OR в скобки, прежде чем добавлять остальные ограничения.'),
  step(queries,'Подготовь строку для печати',
  'TO_CHAR переводит дату в текст по маске. DD — день, MM — месяц, YYYY — год. CONCAT_WS первым аргументом принимает разделитель, потом объединяет части. ROUND(значение, 2) округляет до двух знаков. Для дробного деления используй 1000.0.',
  `SELECT TO_CHAR(act_date,'DD.MM.YYYY') AS day,
       CONCAT_WS('/',registry_no,registry_year) AS code
FROM notarial_act WHERE act_id=1;`,
  'Дата приняла привычный вид, а две части номера объединились в одну строку.',
  'Покажи номера платежей и федеральный сбор в тысячах с округлением до сотых. Начни с самого большого сбора, при равенстве с меньшего номера.',
  `SELECT payment_id, ‹ROUND(federal_fee / 1000.0,2)› AS amount
FROM payment
ORDER BY ‹amount DESC, payment_id›;`,
  'Сначала раздели сумму, потом округли. DESC — сортировка по убыванию.',
  'В ORDER BY можно обращаться к имени вычисленного столбца.',ordered),
  step(queries,'Сравни с общей средней',
  'AVG вычисляет среднее. Подзапрос — отдельный SELECT в скобках. Если он возвращает одно число, это число можно использовать справа от знака сравнения.',
  `SELECT AVG(federal_fee + regional_fee) AS mean
FROM payment;`,
  'Получилось одно число на всю таблицу. Вложим его в условие отбора.',
  'Найди act_id с региональным сбором строго выше среднего регионального сбора.',
  `SELECT act_id FROM payment
WHERE regional_fee > (‹SELECT AVG(regional_fee) FROM payment›);`,
  'Среднее вычисляется по всей payment, без связи с внешней строкой.',
  'Условие использует актуальное среднее. Оно продолжит работать при новых платежах.'),
  step(queries,'Проверь, существует ли связь',
  'EXISTS отвечает «да», если внутри подзапроса есть хотя бы одна строка. Условие ap.client_id = c.client_id связывает проверку с конкретным клиентом. Внутри достаточно SELECT 1. Внешний запрос выводит человека один раз, даже если у него несколько сделок.',
  `SELECT c.client_name FROM client c
WHERE EXISTS (
  SELECT 1 FROM act_party ap
  WHERE ap.client_id = c.client_id
);`,
  'У клиента с тремя сделками в выводе одно имя. Человек без сделок в него не попадёт.',
  'Оставь клиентов, которые хотя бы раз выступали покупателями.',
  `SELECT c.client_name FROM client c
WHERE EXISTS (
  SELECT 1 FROM act_party ap
  WHERE ‹ap.client_id = c.client_id›
    AND ‹ap.party_role = 'Покупатель'›
);`,
  'Сравни номера клиента внутри и снаружи, затем проверь его роль.',
  'Без связи по client_id достаточно было бы одного покупателя во всей базе, чтобы вывести всех клиентов.'),
  step(queries,'Посчитай итоги по группам',
  'GROUP BY собирает строки по равным значениям. COUNT(*) считает строки, SUM складывает, MIN и MAX находят крайние значения. HAVING проверяет уже подсчитанную группу. WHERE применяется до группировки.',
  `SELECT type_id, COUNT(*) AS n FROM notarial_act
GROUP BY type_id HAVING COUNT(*) >= 2;`,
  'Строка результата описывает целый вид действий. Виды с одним действием отсутствуют.',
  'По каждому нотариусу, совершившему не менее трёх действий, покажи notary_id и число действий n. Бери только статус «Совершено».',
  `SELECT notary_id, COUNT(*) AS n
FROM notarial_act
WHERE act_status = 'Совершено'
GROUP BY ‹notary_id›
HAVING ‹COUNT(*) >= 3›;`,
  'Сгруппируй по человеку. На число записей после группировки накладывай условие в HAVING.',
  'В таком отчёте COUNT(*) и COUNT(поле) различаются, если поле может быть NULL.'),
  step(queries,'Дай промежуточному запросу имя',
  'WITH имя AS (запрос) создаёт временный результат на одну команду. Его называют CTE. После закрывающей скобки сразу начинается основной SELECT. Точку с запятой ставят только в конце всего выражения.',
  `WITH fees AS (
  SELECT act_id, federal_fee + regional_fee AS amount FROM payment
)
SELECT act_id, amount FROM fees WHERE amount > 5000;`,
  'Выражение суммы написано один раз. В основном запросе его можно фильтровать по имени.',
  'Допиши временный набор c числом действий каждого нотариуса. Из него выведи только группы с n больше 1.',
  `WITH counts AS (
  SELECT notary_id, ‹COUNT(*) AS n› FROM notarial_act GROUP BY notary_id
)
SELECT * FROM ‹counts WHERE n > 1›;`,
  'В основной части FROM будет имя counts. Здесь n уже существует как обычное поле.',
  'CTE доступен только в этом запросе. Для повторного использования понадобится представление.'),
  step(queries,'Присвой место внутри года',
  'RANK() присваивает место, не объединяя строки. OVER описывает, кого сравниваем. PARTITION BY начинает подсчёт заново в каждой группе. ORDER BY внутри окна задаёт критерий места. При равенстве места совпадут, а после двух первых будет третье.',
  `SELECT registry_year, registry_no,
 RANK() OVER (PARTITION BY registry_year ORDER BY registry_no) AS place
FROM notarial_act;`,
  'В обоих годах есть первое место. Итоговый ORDER BY в конце запроса отдельно управляет порядком показа.',
  'Поставь каждому платежу место по убыванию федерального сбора внутри своего способа оплаты.',
  `SELECT payment_id,
 RANK() OVER (‹PARTITION BY payment_method ORDER BY federal_fee DESC›) AS place
FROM payment;`,
  'Группа — payment_method. Самый большой federal_fee должен получить место 1.',
  'Окно видит отдельные платежи. Если надо ранжировать суммы по людям, предварительно сгруппируй их в CTE.'),
  mix(queries,'Практика · Отчёт по нотариусам',
  'Объедини оплату и действие и собери отдельный итог для каждого нотариуса. Доход — сумма федерального и регионального сборов.',
  'Для нотариусов с двумя и более оплатами выведи notary_id, n — число платежей, total — общий доход. Упорядочь по убыванию total, при равенстве по notary_id.',
  `SELECT a.notary_id, COUNT(*) AS n, SUM(p.federal_fee+p.regional_fee) AS total
FROM notarial_act a JOIN payment p USING(act_id)
GROUP BY a.notary_id HAVING COUNT(*)>=2
ORDER BY total DESC,a.notary_id;`,
  'Начинай с INNER JOIN платежей и действий по act_id. Нужны GROUP BY notary_id и условие HAVING.',
  'Попробуй вслух объяснить, что изменится, если считать действия до соединения с оплатой.',ordered),
  mix(queries,'Практика · Сравни доходы по годам',
  'Здесь два уровня расчёта. Первый запрос складывает сборы для каждого вида действий за каждый год. Второй расставляет полученные суммы по местам. Сначала запусти только первый запрос, затем дай ему имя.',
  'По оплаченным действиям рассчитай сумму федеральных сборов каждого type_id внутри каждого registry_year. Используй CTE. Выведи registry_year, type_id, total и место place от большей суммы в пределах года. Равные суммы делят место, дальше идёт пропуск. Упорядочь по году, месту, type_id.',
  `WITH sums AS (
  SELECT a.registry_year, a.type_id, SUM(p.federal_fee) AS total
  FROM notarial_act a JOIN payment p ON p.act_id=a.act_id
  GROUP BY a.registry_year,a.type_id
)
SELECT registry_year, type_id, total,
  RANK() OVER (PARTITION BY registry_year ORDER BY total DESC) AS place
FROM sums ORDER BY registry_year,place,type_id;`,
  'Внутри WITH sums AS (…) помести JOIN с оплатами, SUM и GROUP BY по двум полям. Во внешнем запросе используй RANK. Год идёт после PARTITION BY, сумма по убыванию — после ORDER BY внутри окна.',
  'Во внутреннем запросе одна строка — один вид за год. Окно сохраняет эти строки и добавляет им места. Для рейтинга по людям замени признак группировки.',{check:'order',labels:true,must:['WITH','RANK','OVER']}),
  step(views,'Сохрани отчёт и обратись к нему',
  'CREATE VIEW имя AS SELECT … сохраняет определение запроса. Для чтения напиши SELECT из этого имени. EXTRACT(YEAR FROM paid_on) извлечёт год из даты оплаты. ::integer приводит значение к целому числу.',
  `CREATE VIEW v_years AS
SELECT payment_id, EXTRACT(YEAR FROM paid_on)::integer AS yr FROM payment;
SELECT * FROM v_years WHERE yr=2025;`,
  'Дата оплаты может отличаться от даты регистрации. Для кассы нужен именно paid_on.',
  'Создай v_fees из act_id и суммы обоих сборов AS amount. Вторым запросом выведи всё представление.',
  `‹CREATE VIEW v_fees AS›
SELECT act_id, ‹federal_fee + regional_fee AS amount› FROM payment;
SELECT * FROM ‹v_fees›;`,
  'Точку с запятой поставь после FROM payment. Затем обратись по имени к v_fees.',
  'При следующем обращении представление прочитает текущие данные.',{probe:'SELECT act_id,amount FROM v_fees'}),
  step(views,'Учти дело без действий',
  'Каждому делу estate_case назначен нотариус. Составной внешний ключ в notarial_act проверяет номер дела case_no вместе с notary_id. LEFT JOIN сохранит и дело без действий. COUNT(a.act_id) пропустит NULL, COUNT(*) посчитал бы пустую пару как одну строку.',
  `SELECT e.case_no, a.act_id FROM estate_case e
LEFT JOIN notarial_act a
  ON a.case_no=e.case_no AND a.notary_id=e.notary_id;`,
  'Одно дело может породить несколько действий. По этим строкам можно собрать сводку.',
  'Посчитай число действий n по каждому делу, включая пустые.',
  `SELECT e.case_no, ‹COUNT(a.act_id)› AS n
FROM estate_case e LEFT JOIN notarial_act a
 ON a.case_no=e.case_no AND a.notary_id=e.notary_id
GROUP BY ‹e.case_no›;`,
  'Считай непустой идентификатор в правой таблице. Группу создаёт номер дела из левой таблицы.',
  'Даже при отсутствии дел без действий в текущей выборке такое соединение нужно для будущих данных.'),
  step(views,'Создай функцию с двумя параметрами',
  'Функция — запрос с входными значениями. CREATE FUNCTION задаёт имя и типы параметров, RETURNS — тип ответа. LANGUAGE SQL AS $$ … $$ выделяет тело. $1 обращается к первому аргументу, $2 ко второму. При вызове в SELECT передай значения в том же порядке.',
  `CREATE FUNCTION act_number(y integer,n integer)
RETURNS integer LANGUAGE SQL AS $$
 SELECT act_id FROM notarial_act
 WHERE registry_year=$1 AND registry_no=$2
$$;
SELECT act_number(2026,1);`,
  'Один номер без года может привести к нескольким действиям.',
  'Создай функцию сложения двух сумм и вызови её для 500 и 200.',
  `CREATE FUNCTION add_fees(a numeric,b numeric)
‹RETURNS numeric› LANGUAGE SQL AS $$
 SELECT ‹$1 + $2›
$$;
SELECT ‹add_fees(500,200)›;`,
  'Для суммы денег оставь тип numeric. Параметры можно также вызвать по имени a и b.',
  'SQL-функция без найденной строки вернёт NULL, если ожидается одно значение.',{probe:'SELECT add_fees(3.2,1.1)'}),
  step(views,'Отклони ошибочный параметр',
  'В языке plpgsql тело заключают в BEGIN … END;. Условие IF … THEN завершается END IF;. RAISE EXCEPTION прерывает выполнение с ошибкой. RETURN отдаёт результат. DEFAULT подставляет значение, когда аргумент опущен. Переданный явно NULL останется NULL.',
  `CREATE FUNCTION chosen(y integer DEFAULT 2026)
RETURNS integer LANGUAGE plpgsql AS $$
BEGIN
  IF y IS NULL OR y < 1 THEN
    RAISE EXCEPTION 'Проверь год';
  END IF;
  RETURN y;
END;
$$;
SELECT chosen(), chosen(2025);`,
  'Пустые скобки используют 2026. С явным аргументом возвращается переданный год.',
  'Если сумма меньше нуля, вызови исключение с текстом «Ошибка». Иначе верни сумму.',
  `CREATE FUNCTION positive(x numeric) RETURNS numeric
LANGUAGE plpgsql AS $$
BEGIN
 IF x < 0 THEN ‹RAISE EXCEPTION 'Ошибка';› END IF;
 ‹RETURN x;›
END;
$$;
SELECT positive(120);`,
  'Сообщение пишется в одинарных кавычках. После END IF нужно вернуть переменную x.',
  'Для проверки неверного аргумента поменяй 120 на -1 и нажми «Выполнить».',
  {probe:`DO $$ BEGIN BEGIN PERFORM positive(-1); EXCEPTION WHEN raise_exception THEN RETURN; END; RAISE check_violation; END; $$; SELECT positive(8)`}),
  step(views,'Верни ноль, если год не найден',
  'Сумму можно сначала записать в переменную, затем проверить и вернуть. В DECLARE укажи имя и тип переменной. В SELECT … INTO это имя получает значение. Если строки нет, переменная станет NULL. COALESCE подставит вместо пропуска 0.',
  `CREATE FUNCTION first_case(y integer)
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE n integer;
BEGIN
  SELECT MIN(registry_no) INTO n FROM notarial_act
  WHERE registry_year=y;
  RETURN COALESCE(n,0);
END;
$$;
SELECT first_case(2026),first_case(1990);`,
  'Первый вызов вернул первый реестровый номер за 2026 год. За 1990 год действий нет, поэтому второй результат равен нулю.',
  'Для функции last_case(y integer DEFAULT 2026) получи максимальный номер реестра за год в n. Если данных нет, верни 0.',
  `CREATE FUNCTION last_case(y integer DEFAULT 2026)
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE n integer;
BEGIN
  SELECT ‹MAX(registry_no) INTO n› FROM notarial_act
  WHERE registry_year=y;
  RETURN ‹COALESCE(n,0)›;
END;
$$;
SELECT last_case(),last_case(1990);`,
  'MAX находит самый большой номер, INTO хранит его в n. В RETURN передай n и запасное значение в COALESCE.',
  'DEFAULT заменяет пропущенный аргумент вызова. COALESCE заменяет отсутствующее значение внутри вычисления. Они решают разные задачи.',{probe:'SELECT last_case(2025),last_case(2001)',must:['INTO']}),
  mix(views,'Практика · Доход нотариуса',
  'Напиши целую функцию на SQL. Начни с внутреннего SELECT, проверь сумму для одного нотариуса, затем замени его номер параметром. Последний запрос в теле SQL-функции уже возвращает результат.',
  'Создай fees_for(id integer) на SQL. Верни numeric — сумму двух сборов по всем действиям указанного нотариуса, при отсутствии оплат 0. Проверь двумя вызовами в одной строке для 1 и 999. Поля назови first_total и missing.',
  `CREATE FUNCTION fees_for(id integer) RETURNS numeric LANGUAGE SQL AS $$
 SELECT COALESCE(SUM(p.federal_fee+p.regional_fee),0)
 FROM notarial_act a JOIN payment p USING(act_id) WHERE a.notary_id=$1
$$;
SELECT fees_for(1) AS first_total, fees_for(999) AS missing;`,
  'Сначала сгруппируй расчёт в SUM для одного notary_id. Заменяй NULL с помощью COALESCE. Не используй GROUP BY, иначе у неизвестного нотариуса не будет строки.',
  'Подумай, какие две даты в проекте влияют на годовой отчёт: регистрация действия и получение платежа.',{probe:'SELECT fees_for(2),fees_for(5)'})
];
