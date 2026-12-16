-- Дополнительные вымышленные данные ЛР 2.7.
ALTER TABLE boarding ADD COLUMN boarding_no integer;
UPDATE boarding SET boarding_no = CASE boarding_id WHEN 2 THEN 2 ELSE 1 END;
ALTER TABLE boarding ALTER COLUMN boarding_no SET NOT NULL;
ALTER TABLE boarding ADD UNIQUE (ticket_id);

INSERT INTO route VALUES
    (11231101,'TR-27',1720,125,'135',110,113);

INSERT INTO flight VALUES
    (26070101,11231101,1111,'2026-07-01 00:00:00','Запланирован'),
    (26091001,11231101,1112,'2026-09-10 14:00:00','Отменён'),
    (26093001,11231101,1112,'2026-09-30 23:59:59.999999','Запланирован'),
    (26100101,11231101,1111,'2026-10-01 00:00:00','Запланирован'),
    (26110101,11231101,1111,'2026-11-01 00:00:00','Запланирован'),
    (26113001,11231101,1111,'2026-11-30 23:59:59.999999','Запланирован'),
    (26120101,11231101,1111,'2026-12-01 00:00:00','Запланирован');

INSERT INTO history VALUES
    (5,101,'2026-07-10 07:00','Задержан'),
    (6,101,'2026-07-10 07:45','Задержан'),
    (7,26091001,'2026-09-10 11:00','Отменен');

INSERT INTO seat VALUES
    (5,1111,'8B','Эконом'),
    (6,1112,'9C','Эконом');

INSERT INTO booking VALUES
    (1004,'2026-06-20',0,7),
    (1005,'2026-06-21',500,8);

INSERT INTO ticket (ticket_id,booking_id,passenger_id,flight_id,price,fare_conditions) VALUES
    (10011,1004,7,26110101,17000,'Эконом'),
    (10041,1004,7,26091001,16000,'Эконом'),
    (10191,1004,7,26110101,21000,'Эконом'),
    (10192,1004,7,26110101,21000,'Эконом');

INSERT INTO boarding (boarding_id,ticket_id,seat_id,boarding_time,boarding_no) VALUES
    (4,10011,2,'2026-10-31 21:30',1);
