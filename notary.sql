-- Нотариальная контора. PostgreSQL 17. Выполняется в чистой базе данных.
-- Все записи и суммы учебные.

-- STEP SCHEMA_NOTARY
CREATE TABLE notary (
    notary_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name varchar(120) NOT NULL CHECK (btrim(full_name) <> ''),
    license_no varchar(24) NOT NULL UNIQUE,
    authorized_on date NOT NULL,
    district varchar(100) NOT NULL,
    phone varchar(24) NOT NULL
);

-- STEP SCHEMA_EMPLOYEE
CREATE TABLE employee (
    employee_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name varchar(120) NOT NULL CHECK (btrim(full_name) <> ''),
    job_title varchar(30) NOT NULL
        CHECK (job_title IN ('Помощник нотариуса', 'Секретарь')),
    hired_on date NOT NULL,
    phone varchar(24) NOT NULL,
    notary_id integer NOT NULL REFERENCES notary (notary_id)
);

-- STEP SCHEMA_CLIENT
CREATE TABLE client (
    client_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    client_name varchar(160) NOT NULL CHECK (btrim(client_name) <> ''),
    client_type varchar(20) NOT NULL
        CHECK (client_type IN ('Физическое лицо', 'Юридическое лицо')),
    identity_doc varchar(40) NOT NULL UNIQUE,
    birth_or_registration_date date NOT NULL,
    address varchar(160) NOT NULL,
    phone varchar(24) NOT NULL
);

-- STEP SCHEMA_ACT_TYPE
CREATE TABLE act_type (
    type_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type_name varchar(100) NOT NULL UNIQUE,
    legal_basis varchar(120) NOT NULL
);

-- STEP SCHEMA_ESTATE_CASE
CREATE TABLE estate_case (
    case_no varchar(24) PRIMARY KEY,
    opened_on date NOT NULL,
    deceased_name varchar(120) NOT NULL,
    died_on date NOT NULL CHECK (died_on <= opened_on),
    case_status varchar(12) NOT NULL CHECK (case_status IN ('Открыто', 'Закрыто')),
    notary_id integer NOT NULL REFERENCES notary (notary_id),
    UNIQUE (case_no, notary_id)
);

-- STEP SCHEMA_NOTARIAL_ACT
CREATE TABLE notarial_act (
    act_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    registry_no integer NOT NULL CHECK (registry_no > 0),
    act_date date NOT NULL,
    act_time time NOT NULL,
    act_status varchar(16) NOT NULL CHECK (act_status IN ('Совершено', 'Отменено')),
    notary_id integer NOT NULL REFERENCES notary (notary_id),
    type_id integer NOT NULL REFERENCES act_type (type_id),
    case_no varchar(24),
    registry_year integer GENERATED ALWAYS AS
        (EXTRACT(YEAR FROM act_date)::integer) STORED,
    CONSTRAINT uq_registry_year_no UNIQUE (registry_year, registry_no),
    CONSTRAINT fk_act_case_owner FOREIGN KEY (case_no, notary_id)
        REFERENCES estate_case (case_no, notary_id)
);

-- STEP SCHEMA_DOCUMENT
CREATE TABLE document (
    document_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    document_name varchar(100) NOT NULL,
    document_type varchar(30) NOT NULL,
    pages smallint NOT NULL CHECK (pages > 0),
    copies smallint NOT NULL CHECK (copies > 0),
    issued_on date NOT NULL,
    act_id integer NOT NULL REFERENCES notarial_act (act_id),
    employee_id integer NOT NULL REFERENCES employee (employee_id)
);

-- STEP SCHEMA_PAYMENT
CREATE TABLE payment (
    payment_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    federal_fee numeric(12,2) NOT NULL CHECK (federal_fee >= 0),
    regional_fee numeric(12,2) NOT NULL CHECK (regional_fee >= 0),
    paid_on date NOT NULL,
    payment_method varchar(16) NOT NULL
        CHECK (payment_method IN ('Наличные', 'Безналичные')),
    act_id integer NOT NULL UNIQUE REFERENCES notarial_act (act_id)
);

-- STEP SCHEMA_CONTRACT
CREATE TABLE contract (
    contract_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    contract_type varchar(40) NOT NULL,
    subject varchar(160) NOT NULL,
    deal_amount numeric(14,2) NOT NULL CHECK (deal_amount >= 0),
    signed_on date NOT NULL,
    act_id integer NOT NULL UNIQUE REFERENCES notarial_act (act_id)
);

-- STEP SCHEMA_APPOINTMENT
CREATE TABLE appointment (
    appointment_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    visit_date date NOT NULL,
    visit_time time NOT NULL,
    visit_status varchar(16) NOT NULL
        CHECK (visit_status IN ('Назначен', 'Завершён', 'Отменён')),
    client_id integer NOT NULL REFERENCES client (client_id),
    notary_id integer NOT NULL REFERENCES notary (notary_id)
);

-- STEP SCHEMA_ACT_PARTY
CREATE TABLE act_party (
    act_id integer REFERENCES notarial_act (act_id),
    client_id integer REFERENCES client (client_id),
    party_role varchar(30) NOT NULL CHECK (btrim(party_role) <> ''),
    PRIMARY KEY (act_id, client_id)
);

-- STEP SEED_NOTARY
INSERT INTO notary (full_name, license_no, authorized_on, district, phone)
VALUES
    ('Миронова Анна Львовна', 'УЧ-54-001', '2011-06-20', 'Новосибирск', 'уч. 101'),
    ('Панов Артём Ильич', 'УЧ-54-002', '2014-09-01', 'Новосибирск', 'уч. 102'),
    ('Сафина Вера Игоревна', 'УЧ-54-003', '2016-05-12', 'Новосибирск', 'уч. 103'),
    ('Рябов Денис Павлович', 'УЧ-54-004', '2018-03-21', 'Новосибирск', 'уч. 104'),
    ('Колесова Лидия Юрьевна', 'УЧ-54-005', '2020-08-07', 'Новосибирск', 'уч. 105');

-- STEP SEED_EMPLOYEE
INSERT INTO employee (full_name, job_title, hired_on, phone, notary_id)
VALUES
    ('Чернова Полина Олеговна', 'Помощник нотариуса', '2018-04-09', 'уч. 201', 1),
    ('Фомин Иван Андреевич', 'Помощник нотариуса', '2021-09-01', 'уч. 202', 2),
    ('Котова Нина Романовна', 'Секретарь', '2020-05-04', 'уч. 203', 3),
    ('Буров Пётр Олегович', 'Помощник нотариуса', '2022-02-15', 'уч. 204', 4),
    ('Белова Мария Ильинична', 'Помощник нотариуса', '2023-06-19', 'уч. 205', 5);

-- STEP SEED_CLIENT
INSERT INTO client
    (client_name, client_type, identity_doc, birth_or_registration_date, address, phone)
VALUES
    ('Орлова Ирина Викторовна', 'Физическое лицо', 'УЧ-П001',
     '1982-05-14', 'ул. Учебная, 1', 'уч. 301'),
    ('Зимин Олег Борисович', 'Физическое лицо', 'УЧ-П002',
     '1975-08-22', 'ул. Учебная, 2', 'уч. 302'),
    ('Лукина Дарья Евгеньевна', 'Физическое лицо', 'УЧ-П003',
     '1991-03-04', 'ул. Учебная, 3', 'уч. 303'),
    ('Зуев Кирилл Ильич', 'Физическое лицо', 'УЧ-П004',
     '1987-12-10', 'ул. Учебная, 4', 'уч. 304'),
    ('Агапова Елена Петровна', 'Физическое лицо', 'УЧ-П005',
     '1977-10-31', 'ул. Учебная, 5', 'уч. 305'),
    ('ООО «Ритм»', 'Юридическое лицо', 'УЧ-Р001',
     '2019-06-21', 'ул. Учебная, 6', 'уч. 306'),
    ('ООО «Маяк»', 'Юридическое лицо', 'УЧ-Р002',
     '2022-02-17', 'ул. Учебная, 7', 'уч. 307'),
    ('Лебедева Алла Сергеевна', 'Физическое лицо', 'УЧ-П006',
     '1994-11-18', 'ул. Учебная, 8', 'уч. 308');

-- STEP SEED_ACT_TYPE
INSERT INTO act_type (type_name, legal_basis)
VALUES
    ('Удостоверение доверенности', 'Основы о нотариате, ст. 59'),
    ('Удостоверение договора', 'Основы о нотариате, ст. 53'),
    ('Свидетельствование копии', 'Основы о нотариате, ст. 77'),
    ('Выдача свидетельства о наследстве', 'Основы о нотариате, ст. 70'),
    ('Свидетельствование подлинности подписи', 'Основы о нотариате, ст. 80');

-- STEP SEED_ESTATE_CASE
INSERT INTO estate_case (case_no, opened_on, deceased_name, died_on, case_status, notary_id)
VALUES
    ('Н-25-01', '2025-03-03', 'Орлов Виктор Михайлович', '2025-02-14', 'Закрыто', 1),
    ('Н-25-02', '2025-08-18', 'Зимина Галина Ивановна', '2025-07-02', 'Закрыто', 2),
    ('Н-25-03', '2025-08-27', 'Лукин Евгений Петрович', '2025-07-26', 'Открыто', 1),
    ('Н-26-01', '2026-01-15', 'Зуева Лариса Андреевна', '2025-12-29', 'Открыто', 4),
    ('Н-26-02', '2026-02-06', 'Агапов Пётр Николаевич', '2026-01-20', 'Открыто', 5);

-- STEP SEED_NOTARIAL_ACT
INSERT INTO notarial_act
    (registry_no, act_date, act_time, act_status, notary_id, type_id, case_no)
VALUES
    (1, '2025-09-01', '09:30', 'Совершено', 1, 2, NULL),
    (2, '2025-09-01', '10:00', 'Совершено', 1, 4, 'Н-25-01'),
    (3, '2025-10-14', '11:00', 'Совершено', 2, 1, NULL),
    (4, '2025-11-07', '12:30', 'Совершено', 2, 2, NULL),
    (5, '2025-12-08', '14:00', 'Совершено', 3, 3, NULL),
    (1, '2026-02-02', '09:00', 'Совершено', 1, 2, NULL),
    (2, '2026-02-03', '10:15', 'Совершено', 2, 4, 'Н-25-02'),
    (3, '2026-02-05', '10:00', 'Совершено', 4, 2, NULL),
    (4, '2026-02-11', '11:30', 'Совершено', 1, 3, 'Н-25-03'),
    (5, '2026-03-04', '13:00', 'Совершено', 5, 2, NULL),
    (6, '2026-03-11', '10:30', 'Совершено', 4, 3, 'Н-26-01'),
    (7, '2026-03-16', '14:00', 'Совершено', 5, 5, 'Н-26-02'),
    (8, '2026-03-20', '09:40', 'Отменено', 1, 1, NULL),
    (9, '2026-03-25', '15:10', 'Совершено', 1, 4, 'Н-25-03');

-- STEP SEED_DOCUMENT
INSERT INTO document
    (document_name, document_type, pages, copies, issued_on, act_id, employee_id)
VALUES
    ('Договор купли-продажи квартиры', 'Договор', 5, 3, '2025-09-01', 1, 1),
    ('Свидетельство о праве на наследство', 'Свидетельство', 2, 1, '2025-09-01', 2, 1),
    ('Доверенность на получение документов', 'Доверенность', 2, 2, '2025-10-14', 3, 2),
    ('Копия регистрационного документа', 'Копия', 3, 2, '2025-12-08', 5, 3),
    ('Свидетельство о праве на наследство', 'Свидетельство', 2, 1, '2026-02-03', 7, 2),
    ('Договор займа', 'Договор', 4, 3, '2026-02-05', 8, 4),
    ('Договор аренды помещения', 'Договор', 5, 3, '2026-03-04', 10, 5),
    ('Свидетельство о праве на наследство', 'Свидетельство', 2, 1, '2026-03-25', 14, 1);

-- STEP SEED_PAYMENT
INSERT INTO payment (federal_fee, regional_fee, paid_on, payment_method, act_id)
VALUES
    (3500, 5400, '2025-09-01', 'Безналичные', 1),
    (2600, 3100, '2025-09-01', 'Безналичные', 2),
    (200, 1350, '2025-10-14', 'Наличные', 3),
    (1800, 4200, '2025-11-07', 'Безналичные', 4),
    (100, 600, '2025-12-08', 'Наличные', 5),
    (2200, 4700, '2026-02-02', 'Безналичные', 6),
    (3200, 3100, '2026-02-03', 'Безналичные', 7),
    (1200, 3900, '2026-02-05', 'Безналичные', 8),
    (100, 500, '2026-02-11', 'Наличные', 9),
    (1600, 4200, '2026-03-04', 'Безналичные', 10),
    (100, 450, '2026-03-11', 'Наличные', 11),
    (200, 850, '2026-03-16', 'Наличные', 12),
    (2400, 3100, '2026-03-25', 'Безналичные', 14);

-- STEP SEED_CONTRACT
INSERT INTO contract (contract_type, subject, deal_amount, signed_on, act_id)
VALUES
    ('Купля-продажа', 'Квартира', 4200000, '2025-09-01', 1),
    ('Купля-продажа', 'Гараж', 650000, '2025-11-07', 4),
    ('Дарение', 'Доля в квартире', 1200000, '2026-02-02', 6),
    ('Заём', 'Денежные средства', 250000, '2026-02-05', 8),
    ('Аренда', 'Нежилое помещение, годовая плата', 720000, '2026-03-04', 10);

-- STEP SEED_APPOINTMENT
INSERT INTO appointment (visit_date, visit_time, visit_status, client_id, notary_id)
VALUES
    ('2026-02-02', '09:00', 'Завершён', 1, 1),
    ('2026-02-03', '10:15', 'Завершён', 2, 2),
    ('2026-02-05', '10:00', 'Завершён', 4, 4),
    ('2026-03-04', '13:00', 'Завершён', 6, 5),
    ('2026-03-20', '09:40', 'Отменён', 5, 1),
    ('2026-12-22', '11:00', 'Назначен', 8, 2);

-- STEP SEED_ACT_PARTY
INSERT INTO act_party (act_id, client_id, party_role)
VALUES
    (1, 1, 'Продавец'), (1, 3, 'Покупатель'), (2, 1, 'Наследник'),
    (3, 2, 'Доверитель'), (4, 2, 'Продавец'), (4, 4, 'Покупатель'),
    (5, 6, 'Заявитель'), (6, 1, 'Даритель'), (6, 3, 'Одаряемый'),
    (7, 2, 'Наследник'), (8, 4, 'Заёмщик'), (8, 5, 'Заимодавец'),
    (9, 3, 'Наследник'), (10, 6, 'Арендатор'), (10, 7, 'Арендодатель'),
    (11, 4, 'Наследник'), (12, 5, 'Наследник'),
    (13, 5, 'Доверитель'), (14, 3, 'Наследник');

