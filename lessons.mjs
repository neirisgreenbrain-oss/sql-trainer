// ‹...› marks the part the student writes. A synthesis exercise starts blank.
export function step(group,title,explain,demo,observe,prompt,template,hint,why,options={}){
  const answer=template.replace(/[‹›]/g,'');
  const start=template.replace(/‹[^›]+›/g,'___');
  if(start===answer && !options.combine) throw Error('Нет пропуска: '+title);
  return {group,title,explain,demo,observe,prompt,answer,starter:options.combine?'':start,hint,why,...options};
}
export function mix(group,title,explain,prompt,answer,hint,why,options={}){
  return step(group,title,explain,'','',prompt,answer,hint,why,{...options,combine:true});
}
export const notice={check:'notice'};
export const ordered={check:'order'};

export const readRows=step('С чего начать','Прочитай столбец из таблицы',
  'Таблица похожа на лист Excel. В ticket одна строка описывает один билет. Столбец ticket_id хранит его номер, price — цену. Прочитай код вслух: «покажи номер билета из таблицы билетов». SELECT задаёт, что показать. FROM — откуда взять. Точка с запятой завершает команду.',
  `SELECT ticket_id
FROM ticket;`,
  'Здесь один столбец и много строк. Каждая строка относится к своему билету. Звёздочка * вместо имени показала бы все столбцы.',
  'Вместо номера выведи цену каждого билета. Выбери поле ниже или впиши его вместо ___.',
  `SELECT ‹price›
FROM ticket;`,
  'В строке SELECT укажи поле с ценой. Имена столбцов пишут без одинарных кавычек.',
  'Теперь ты выбрал другой столбец. Набор билетов остался тем же.',{bank:['ticket_id','price','passenger_id'],predict:'Сколько будет столбцов?'});
export const filterRows=step('С чего начать','Найди один билет',
  'Поля перечисляют через запятую. Условие после WHERE проверяется для каждой строки. Знак = сравнивает значения. В поле ticket_id у каждого билета свой номер, поэтому по нему можно найти ровно одну строку.',
  `SELECT ticket_id, price
FROM ticket
WHERE ticket_id = 10011;`,
  'Остаётся только билет 10011. Убери условие мысленно — тогда увидишь весь список.',
  'Покажи номер и цену только билета 10051. Напиши условие целиком после WHERE.',
  `SELECT ticket_id, price
FROM ticket
WHERE ‹ticket_id = 10051›;`,
  'Слева поставь поле ticket_id, справа число 10051. Между ними нужен знак сравнения.',
  'Выбор столбцов отвечает за ширину результата, WHERE — за строки.',{bank:['ticket_id = 10011','price = 10051','ticket_id = 10051'],predict:'Сколько останется билетов?'});
export const sortRows=step('С чего начать','Оставь нужные строки и упорядочи их',
  'Для текста нужны одинарные кавычки, например \'Студент\'. Числа пишут без них. Знак > означает строго больше, >= включает границу. ORDER BY задаёт очерёдность. ASC — по возрастанию, DESC — по убыванию. Второе поле разрешает ничью.',
  `SELECT full_name, category_name
FROM passenger
WHERE category_name = 'Студент'
ORDER BY full_name;`,
  'Видны только студенты. Первой будет фамилия или имя, с которого начинается первая по алфавиту строка.',
  'Выведи номер и цену билетов дороже 15 000. Сначала самые дорогие, при равенстве — меньший номер.',
  `SELECT ticket_id, price FROM ticket
WHERE ‹price > 15000›
ORDER BY ‹price DESC, ticket_id›;`,
  'Здесь два пропуска. После WHERE напиши сравнение. Для сортировки перечисли сначала цену с DESC и затем номер.',
  'Условие проверяется до сортировки. Билет ровно за 15 000 не проходит.',ordered);
export const link=step('Связи','Свяжи билет с пассажиром',
  'В ticket есть номер пассажира passenger_id, а его имя full_name лежит в passenger. JOIN подбирает пары строк. После ON укажи, какие значения должны совпасть. Короткие имена t и p задаём после таблиц. Точка в p.full_name означает «столбец full_name из p».',
  `SELECT t.ticket_id, p.full_name
FROM ticket AS t
JOIN passenger AS p
  ON p.passenger_id = t.passenger_id
WHERE t.ticket_id = 10011;`,
  'За номером 10011 стоит Анна Ясная. Если поменять номер, PostgreSQL сам найдёт нужного пассажира.',
  'Для каждого билета выведи ticket_id и категорию пассажира category_name. Допиши связь между таблицами.',
  `SELECT t.ticket_id, p.category_name
FROM ticket t
JOIN passenger p ON ‹p.passenger_id = t.passenger_id›;`,
  'Соедини строки по номеру человека. Номер билета для этого не подходит. AS перед коротким именем можно опустить.',
  'Один пассажир может купить несколько билетов. Имя повторится столько раз, сколько билетов найдено.');
export const linkFlight=step('Связи','Пройди от билета к маршруту',
  'Вылет flight — конкретное событие с датой. Маршрут route — направление, которое повторяется. В ticket нет route_id. Сначала находим вылет по flight_id, затем из найденной строки берём route_id. Каждая новая таблица добавляет свой JOIN.',
  `SELECT t.ticket_id, f.scheduled_departure
FROM ticket t
JOIN flight f ON f.flight_id = t.flight_id;`,
  'Для каждого билета появилось время. Сравни его с исходными данными в flight.',
  'Добавь к каждому билету номер маршрута route_no. Таблица route получила имя r.',
  `SELECT t.ticket_id, r.route_no
FROM ticket t
JOIN flight f ON f.flight_id = t.flight_id
JOIN route r ON ‹r.route_id = f.route_id›;`,
  'У route и flight общий столбец route_id. Сравни его у r и f.',
  'Так строят длинные запросы — присоединяют по одной таблице и смотрят, какие поля стали доступны.');
export const sumRows=step('Расчёты','Посчитай строки и сумму',
  'COUNT(*) считает строки. SUM(price) складывает цены, AVG(price) находит среднюю цену. После AS можно дать результату имя. Оно станет заголовком столбца. Если строк нет, COUNT вернёт 0, а SUM и AVG вернут NULL — отсутствие значения.',
  `SELECT COUNT(*) AS tickets, SUM(price) AS total
FROM ticket WHERE booking_id = 1001;`,
  'Одна бронь может включать несколько билетов. Здесь две цены складываются в 39 600.',
  'Посчитай число и сумму билетов брони 1004. Назови результаты tickets и total.',
  `SELECT ‹COUNT(*)› AS tickets, ‹SUM(price)› AS total
FROM ticket WHERE booking_id = 1004;`,
  'Первый расчёт считает все строки, у второго внутри скобок стоит имя поля цены.',
  'Одна строка содержит два итога. Сумма окажется равной 97 500.',{labels:true});
export const groups=step('Расчёты','Собери отдельный итог для каждой группы',
  'GROUP BY объединяет одинаковые значения в группы. После него COUNT и SUM считаются внутри каждой группы. Любое простое поле в SELECT должно быть определено для всей группы. Для двух признаков перечисли оба через запятую.',
  `SELECT booking_id, COUNT(*) AS tickets
FROM ticket
GROUP BY booking_id;`,
  'В каждой строке теперь одна бронь. У брони 1001 два билета.',
  'Посчитай число билетов на каждый вылет. Верни flight_id и tickets.',
  `SELECT flight_id, COUNT(*) AS tickets
FROM ticket
GROUP BY ‹flight_id›;`,
  'Проверь, что группируешь по вылету, а не по брони.',
  'У вылетов без билетов здесь нет группы. Для них понадобится внешнее соединение.',{labels:true});
export const updateOne=step('Изменения','Измени одну строку и увидь результат',
  'UPDATE указывает таблицу. SET задаёт новое значение столбца. Справа можно использовать прежнее значение. WHERE выбирает строки, без него изменится вся таблица. RETURNING показывает строку после изменения. Каждый запуск здесь начинает с исходной учебной базы.',
  `UPDATE ticket SET price = price + 100
WHERE ticket_id = 10051
RETURNING ticket_id, price;`,
  'У билета 10051 было 12 000. После прибавления получится 12 100. Повторный запуск в тренажёре снова начнётся с 12 000.',
  'Прибавь 10 минут к duration_min только для маршрута 11113101. Проверь изменение через RETURNING.',
  `UPDATE route
SET ‹duration_min = duration_min + 10›
WHERE ‹route_id = 11113101›
RETURNING route_id, duration_min;`,
  'Слева от = поставь duration_min, справа — старое значение плюс 10. Укажи номер нужной строки.',
  'Маршрут стал длиться 100 минут. Изменение не должно затронуть другие маршруты.',{probe:'SELECT route_id,duration_min FROM route',must:['UPDATE','RETURNING']});
export const doBlock=step('Блоки PL/pgSQL','Выведи первое сообщение',
  'Обычный запрос возвращает таблицу. Если нужны шаги, условия и циклы, в PostgreSQL есть язык PL/pgSQL. DO запускает один блок. Пары $$ ограничивают его текст. Между BEGIN и END идут действия. RAISE NOTICE печатает сообщение в одинарных кавычках.',
  `DO $$
BEGIN
  RAISE NOTICE 'Привет';
END;
$$;`,
  'Посмотри в «Сообщения». Внутри блока каждая команда заканчивается точкой с запятой. После закрывающих $$ завершается весь DO.',
  'Напечатай слово Готово. Напиши всю строку сообщения с точкой с запятой.',
  `DO $$
BEGIN
  ‹RAISE NOTICE 'Готово';›
END;
$$;`,
  'После RAISE NOTICE поставь текст в одинарных кавычках. Точка с запятой идёт после закрывающей кавычки.',
  'Сообщение видно в выводе, но оно не добавляет строку в таблицу.',notice);
export const variable=step('Блоки PL/pgSQL','Запомни число в переменной',
  'Переменная хранит значение между командами. Перед BEGIN ставят DECLARE и перечисляют имена с типами. integer хранит целое, numeric — число с дробной частью, text — текст. Знак := записывает значение. Знак % в сообщении заменяется тем, что стоит после запятой.',
  `DO $$
DECLARE
  fee integer := 200;
BEGIN
  fee := fee + 50;
  RAISE NOTICE 'Доплата: %', fee;
END;
$$;`,
  'Какое число будет вместо %? Сначала в fee лежало 200, затем туда записали 250.',
  'Объяви rate типа integer со значением 12000 и подставь в сообщение. Должно получиться «Цена: 12000».',
  `DO $$
DECLARE
  ‹rate integer := 12000;›
BEGIN
  RAISE NOTICE 'Цена: %', ‹rate›;
END;
$$;`,
  'В объявлении нужны имя, тип, := и число. В сообщении после запятой укажи имя без кавычек.',
  'Если написать имя внутри кавычек, оно станет текстом. Переменная живёт только до конца блока.',{...notice,must:['DECLARE','rate']});
export const into=step('Блоки PL/pgSQL','Положи результат запроса в переменную',
  'ticket.price%TYPE означает «возьми тип столбца price из ticket». SELECT price INTO cost направляет цену в cost. Тут INTO стоит до FROM. Для одного значения выбирай одну строку. Слово STRICT после INTO потребует ровно одну строку, иначе будет ошибка.',
  `DO $$
DECLARE
  cost ticket.price%TYPE;
BEGIN
  SELECT price INTO cost
  FROM ticket WHERE ticket_id = 10051;
  RAISE NOTICE 'Цена: %', cost;
END;
$$;`,
  'Появится сообщение с суммой 12000.00. Дробные знаки пришли из типа столбца.',
  'Считай базовый тариф base_rate билета 10081 в переменную base. Напечатай его без дополнительного текста.',
  `DO $$
DECLARE base ‹ticket.base_rate%TYPE›;
BEGIN
  SELECT ‹base_rate INTO base›
  FROM ticket WHERE ticket_id = 10081;
  RAISE NOTICE '%', base;
END;
$$;`,
  'Тип берём у ticket.base_rate. После SELECT укажи столбец, INTO и имя переменной.',
  'Базовый тариф равен 30000.00. У этого же билета итоговая цена другая.',{...notice,must:['INTO','%TYPE']});
export const ifStep=step('Блоки PL/pgSQL','Выбери одно действие',
  'IF проверяет условие. После THEN идут действия при истине. ELSIF задаёт следующую проверку, ELSE — оставшийся случай. Выполнится только первая подходящая ветка. Заверши конструкцию словами END IF;.',
  `DO $$
DECLARE n integer := 30;
BEGIN
  IF n < 30 THEN RAISE NOTICE 'Мало';
  ELSIF n <= 75 THEN RAISE NOTICE 'Норма';
  ELSE RAISE NOTICE 'Много';
  END IF;
END;
$$;`,
  'При n = 30 первая проверка ложна, вторая истинна. Вывод — «Норма».',
  'Значение n = 75 ещё входит в норму. Дополни проверку для диапазона от 30 до 75 включительно.',
  `DO $$
DECLARE n integer := 75;
BEGIN
  IF n < 30 THEN RAISE NOTICE 'Мало';
  ‹ELSIF n <= 75 THEN› RAISE NOTICE 'Норма';
  ELSE RAISE NOTICE 'Много';
  END IF;
END;
$$;`,
  'Нижняя граница уже проверена в IF. Начни с ELSIF и включи саму границу 75.',
  'Проверь себя устно: куда попадут 29, 30 и 76?',{...notice,must:['ELSIF|ELSEIF']});
export const each=step('Циклы','Пройди по списку значений',
  'Массив — упорядоченный список. ARRAY[2,5,8] содержит три числа. Переменная i по очереди получит каждое из них. FOREACH начинает обход, IN ARRAY указывает на список, LOOP и END LOOP ограничивают повторяемые действия.',
  `DO $$
DECLARE i integer;
BEGIN
  FOREACH i IN ARRAY ARRAY[2,5,8] LOOP
    RAISE NOTICE 'Номер %', i;
  END LOOP;
END;
$$;`,
  'Два слова ARRAY подряд нужны по разным причинам. Первое — часть команды, второе создаёт список.',
  'Покажи числа 10 и 20 по одному в двух сообщениях. Допиши заголовок цикла.',
  `DO $$
DECLARE i integer;
BEGIN
  ‹FOREACH i IN ARRAY ARRAY[10,20] LOOP›
    RAISE NOTICE '%', i;
  END LOOP;
END;
$$;`,
  'Начни с FOREACH i IN ARRAY. После этого создай список и поставь LOOP.',
  'Внутри цикла можно подставить i в WHERE и выполнить один расчёт для нескольких номеров.',{...notice,must:['FOREACH']});
