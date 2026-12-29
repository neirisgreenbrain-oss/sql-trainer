-- Сокращённая учебная база. Идентификаторы из заданий, вымышленные пассажиры.
CREATE TABLE country(country_id int PRIMARY KEY,country_name varchar(100) NOT NULL);
CREATE TABLE city(city_id int PRIMARY KEY,country_id int REFERENCES country,city_name varchar(100) NOT NULL);
CREATE TABLE airport(airport_id int PRIMARY KEY,city_id int REFERENCES city,airport_code char(3),airport_name varchar(150));
CREATE TABLE airplane(airplane_id int PRIMARY KEY,brand varchar(100),model varchar(100),range_km int,airplane_class varchar(50));
CREATE TABLE seat(seat_id int PRIMARY KEY,airplane_id int REFERENCES airplane,seat_no varchar(10),fare_conditions varchar(50));
CREATE TABLE route(route_id int PRIMARY KEY,departure_airport_id int REFERENCES airport,arrival_airport_id int REFERENCES airport,route_no varchar(20),duration_min int,distance_km int,schedule_pattern varchar(7));
CREATE TABLE flight(flight_id int PRIMARY KEY,route_id int REFERENCES route,airplane_id int REFERENCES airplane,scheduled_departure timestamp);
CREATE TABLE history(history_id int PRIMARY KEY,flight_id int REFERENCES flight,status_name varchar(100),status_time timestamp);
CREATE TABLE passenger(passenger_id int PRIMARY KEY,full_name varchar(150),passport_no varchar(50),birth_date date,gender char(1),category_name varchar(50));
CREATE TABLE booking(booking_id int PRIMARY KEY,booking_date date,total_amount numeric(10,2));
CREATE TABLE ticket(ticket_id int PRIMARY KEY,booking_id int REFERENCES booking,passenger_id int REFERENCES passenger,flight_id int REFERENCES flight,sale_date date,days_before_flight int,base_rate numeric(10,2),actual_rate numeric(10,2),baggage_price numeric(10,2),service_price numeric(10,2),discount_percent int,price numeric(10,2));
CREATE TABLE boarding(boarding_id int PRIMARY KEY,ticket_id int UNIQUE REFERENCES ticket,seat_id int REFERENCES seat,boarding_no int,registration_time timestamp);
INSERT INTO country VALUES(1,'Россия'),(2,'Турция');
INSERT INTO city VALUES(1,1,'Москва'),(2,1,'Санкт-Петербург'),(3,1,'Новосибирск'),(4,2,'Анталья'),(5,1,'Сочи'),(6,1,'Владивосток');
INSERT INTO airport VALUES
(111,1,'DME','Домодедово'),(112,1,'SVO','Шереметьево'),(131,2,'LED','Пулково'),
(211,3,'OVB','Толмачёво'),(421,4,'AYT','Анталья'),(411,5,'AER','Сочи'),(311,6,'VVO','Кневичи');
INSERT INTO airplane VALUES
(1111,'Sukhoi','Superjet',3000,'Ближнемагистральный'),
(2222,'Airbus','A320neo',6200,'Среднемагистральный'),
(2223,'Boeing','737',5700,'Среднемагистральный'),
(3331,'Boeing','777',14000,'Дальнемагистральный'),
(3332,'Airbus','A350',15000,'Дальнемагистральный');
INSERT INTO seat SELECT airplane_id*100+x,airplane_id,
 (ARRAY['1A','1B','2A','2B','3A','3B','4A','4B','10A','10B'])[x],
 CASE WHEN x<3 THEN 'Бизнес' ELSE 'Эконом' END
 FROM airplane CROSS JOIN generate_series(1,10) AS x
 WHERE x<=CASE airplane_id WHEN 1111 THEN 4 WHEN 2222 THEN 6 ELSE 10 END;
INSERT INTO route VALUES
(11231101,112,311,'FLY-231',490,5800,'246'),
(11241101,112,411,'FLY-241',195,1840,'1234567'),
(11113101,111,131,'FLY-211',90,650,'1234567'),
(11121101,111,211,'FLY-221',213,2890,'1357'),
(21111101,211,111,'FLY-222',239,2890,'246'),
(13142101,131,421,'FLY-341',310,2500,'357');
INSERT INTO flight VALUES
(26070101,13142101,2223,'2026-07-01 16:30'),
(26071001,11121101,2222,'2026-07-10 14:10'),
(26072001,21111101,2222,'2026-07-20 02:10'),
(26072501,11231101,3332,'2026-07-25 19:15'),
(26081101,11241101,2222,'2026-08-11 23:45'),
(26082401,11113101,1111,'2026-08-24 08:00'),
(26091001,11231101,3331,'2026-09-10 19:15'),
(26093001,11121101,2222,'2026-09-30 23:59:59.999999'),
(26100101,13142101,2223,'2026-10-01 00:00'),
(26102401,11241101,2222,'2026-10-24 23:45'),
(26110101,13142101,2223,'2026-11-01 00:00'),
(26110301,11231101,3332,'2026-11-03 19:15'),
(26113001,11113101,1111,'2026-11-30 23:59:59.999999'),
(26120101,11121101,2222,'2026-12-01 00:00');
INSERT INTO history VALUES
(1,26070101,'Регистрация','2026-07-01 14:00'),
(2,26070101,'Задержан','2026-07-01 15:10'),
(3,26070101,'Задержан','2026-07-01 16:00'),
(4,26070101,'Вылетел','2026-07-01 17:20'),
(5,26071001,'Вылетел','2026-07-10 14:10'),
(6,26091001,'Регистрация','2026-09-10 16:00'),
(7,26091001,'Отменен','2026-09-10 16:30'),
(8,26081101,'Задержан','2026-08-11 22:30'),
(9,26081101,'Вылетел','2026-08-12 00:10'),
(10,26110101,'Регистрация','2026-11-01 00:00'),
(11,26110101,'Вылетел','2026-11-01 01:15');
INSERT INTO passenger VALUES
(101,'Анна Ясная','AB-001','2005-07-21','Ж','Студент'),
(102,'Лев Рассветов','AB-002','2004-09-12','М','Студент'),
(103,'Ева Лесная','AB-003','1991-04-03','Ж','Взрослый'),
(104,'Илья Маяков','AB-004','1988-03-10','М','Взрослый'),
(105,'Нина Луговая','AB-005','2006-12-31','Ж','Студент'),
(106,'Глеб Маяков','AB-006','2018-02-11','М','Ребенок'),
(107,'Юрий Речной','AB-007','1980-01-21','М','Взрослый'),
(108,'Алиса Ясная','AB-008','2017-10-01','Ж','Ребенок'),
(109,'Жанна Степная','AB-009','1990-08-13','Ж','Взрослый');
INSERT INTO booking VALUES
(1001,'2026-08-15',39600),(1002,'2026-05-20',24500),(1003,'2026-07-10',7500),
(1004,'2026-09-01',0),(1005,'2026-06-01',12000),(1006,'2026-06-15',18500),
(1007,'2026-07-05',22000),(1008,'2026-07-20',40000),(1010,'2026-05-10',7500),
(1017,'2026-05-01',40000),(1019,'2026-10-01',15000),(1020,'2026-10-01',0);
INSERT INTO ticket VALUES
(10011,1001,101,26102401,'2026-08-15',70,12000,22000,NULL,NULL,NULL,22000),
(10012,1001,108,26102401,'2026-08-15',70,12000,22000,NULL,NULL,20,17600),
(10021,1002,104,26070101,'2026-05-20',42,15000,22000,NULL,NULL,50,11000),
(10022,1002,106,26070101,'2026-05-20',42,15000,22000,2500,NULL,50,13500),
(10031,1003,107,26082401,'2026-07-10',45,3000,5000,NULL,NULL,NULL,5000),
(10032,1003,108,26082401,'2026-07-10',45,3000,5000,NULL,NULL,50,2500),
(10041,1004,103,26091001,'2026-09-01',9,40000,65000,NULL,NULL,NULL,65000),
(10042,1004,106,26091001,'2026-09-01',9,40000,65000,NULL,NULL,50,32500),
(10051,1005,102,26071001,'2026-06-01',39,12000,15000,NULL,NULL,20,12000),
(10061,1006,103,26072501,'2026-06-15',40,30000,20000,1500,1625,20,18500),
(10071,1007,104,26072001,'2026-07-05',15,15000,22000,NULL,NULL,NULL,22000),
(10081,1008,105,26081101,'2026-07-20',22,30000,50000,NULL,NULL,20,40000),
(10101,1010,104,26082401,'2026-05-10',106,3000,15000,NULL,NULL,50,7500),
(10171,1017,105,26072501,'2026-05-01',85,30000,40000,NULL,NULL,NULL,40000),
(10191,1019,102,26110301,'2026-10-01',33,30000,15000,NULL,NULL,NULL,15000);
INSERT INTO boarding VALUES
(1,10011,222203,1,'2026-10-24 21:30'),
(2,10021,222305,1,'2026-07-01 14:15'),
(3,10031,111103,1,'2026-08-24 06:12'),
(4,10051,222205,1,'2026-07-10 12:15'),
(5,10061,333205,1,'2026-07-25 17:30'),
(6,10071,222201,1,'2026-07-20 00:15'),
(7,10081,222203,1,'2026-08-11 22:45'),
(8,10101,111102,2,'2026-08-24 06:10'),
(9,10032,111104,3,'2026-08-24 06:11'),
(10,10171,333206,2,'2026-07-25 17:22');
