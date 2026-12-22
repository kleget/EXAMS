"use strict";

/**
 * Обогащает site/data/kb_data.js двусторонней связью:
 * 1. Добавляет KB.questionMap — полный реестр официальных вопросов
 *    (Коллоквиум №1 БД, Коллоквиум №2 БД, Лабы №1–8 БД, Темы и Билеты C++)
 *    с точным указанием блока (topicId) и раздела теории (sectionIndex), где лежит ответ.
 * 2. Проставляет в каждом topic.sections[i].answersQuestions и topic.coveredQuestions
 *    ссылки обратно на вопросы, чтобы при чтении теории сразу было видно,
 *    на какой именно вопрос и откуда этот абзац отвечает.
 */

const fs = require("node:fs");
const path = require("node:path");

const KB_PATH = path.resolve(__dirname, "..", "site", "data", "kb_data.js");

const QUESTION_MAP = [
  // =========================================================================
  // БД — КОЛЛОКВИУМ №1 (Лекции 1–7, 21 официальный вопрос Новикова)
  // =========================================================================
  {
    id: "bd-c1-q01",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 1",
    question: "Особенности и значение Big Data",
    topicId: "bd-c1-1",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Что такое Большие Данные и чем они отличаются от обычных» (3V/5V, масштаб и ценность)"
  },
  {
    id: "bd-c1-q02",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 2 (ч. 1)",
    question: "Основы управления и направления работы с большими данными",
    topicId: "bd-c1-1",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Три фундаментальных принципа систем Big Data» (Scale-Out, отказоустойчивость, локальность)"
  },
  {
    id: "bd-c1-q02b",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 2 (ч. 2)",
    question: "Задача управления большими данными. Фазы взаимодействия (модель Чисхолма)",
    topicId: "bd-c1-1",
    sectionIndex: 2,
    whereHint: "Раздел 3: «7 активных фаз взаимодействия с данными (модель Малькольма Чисхолма)» + интерактивная схема"
  },
  {
    id: "bd-c1-q03",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 3",
    question: "Трансформация работы организации по управлению данными",
    topicId: "bd-c1-1",
    sectionIndex: 3,
    whereHint: "Раздел 4: «7 правил Data-Driven трансформации и главные проблемы Big Data»"
  },
  {
    id: "bd-c1-q04",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 4",
    question: "Место слоя хранения в экосистеме данных: от источников до витрин/ML. Рабочие нагрузки: OLTP, OLAP, HTAP",
    topicId: "bd-c1-2",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Сравнение нагрузок OLTP, OLAP и HTAP» (таблица + пример сервиса такси)"
  },
  {
    id: "bd-c1-q05",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 5",
    question: "SLO/SLI для хранения: доступность, задержки, пропускная способность, стоимость",
    topicId: "bd-c1-2",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Метрики надёжности и качества слоя данных: SLI, SLO, SLA»"
  },
  {
    id: "bd-c1-q06",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 6",
    question: "Принципы разделения хранилища и вычислений (Compute vs Storage)",
    topicId: "bd-c1-2",
    sectionIndex: 2,
    whereHint: "Раздел 3: «От Shared-Nothing к разделению Compute и Storage» + схема выше"
  },
  {
    id: "bd-c1-q07",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 7",
    question: "Schema-on-write vs schema-on-read; эволюция схем",
    topicId: "bd-c1-3",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Schema-on-Write против Schema-on-Read» (сравнительная таблица)"
  },
  {
    id: "bd-c1-q08a",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 8 (ч. 1)",
    question: "Моделирование под аналитику: звездная схема и «снежинка»",
    topicId: "bd-c1-3",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Аналитическое моделирование витрин: Звезда vs Снежинка» + схема"
  },
  {
    id: "bd-c1-q08b",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 8 (ч. 2)",
    question: "Обзор методологии Data Vault 2.0 (Hub, Link, Satellite)",
    topicId: "bd-c1-3",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Методология Data Vault 2.0 (Hub, Link, Satellite)»"
  },
  {
    id: "bd-c1-q09a",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 9 (ч. 1)",
    question: "Доменно-ориентированный подход (основания для Data Mesh)",
    topicId: "bd-c1-4",
    sectionIndex: 0,
    whereHint: "Раздел 1: «4 столпа архитектуры Data Mesh и зональность хранения»"
  },
  {
    id: "bd-c1-q09b",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 9 (ч. 2)",
    question: "Контракты данных (Data Contracts)",
    topicId: "bd-c1-4",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Контракты данных (Data Contracts)»"
  },
  {
    id: "bd-c1-q10",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 10",
    question: "Совместимость схем: backward / forward / full",
    topicId: "bd-c1-4",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Совместимость схем: Backward, Forward и Full» (таблица)"
  },
  {
    id: "bd-c1-q11a",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 11 (обзор)",
    question: "Локальные ФС, распределённые ФС (HDFS), объектные сторы (S3/GCS/Azure)",
    topicId: "bd-c1-5",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Сравнение трёх поколений систем хранения»"
  },
  {
    id: "bd-c1-q11b",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 11 (HDFS)",
    question: "Устройство распределённой ФС HDFS (NameNode, DataNode, проблема мелких файлов)",
    topicId: "bd-c1-5",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Как устроен HDFS и почему он боится маленьких файлов»"
  },
  {
    id: "bd-c1-q11c",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 11 (S3)",
    question: "Объектные хранилища (S3/GCS/Azure): устройство объекта и неизменяемость",
    topicId: "bd-c1-5",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Почему объектные сторы (S3) победили в современных Lakehouse»"
  },
  {
    id: "bd-c1-q12",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 12",
    question: "Репликация и кодирование стирания (Erasure Coding) на уровне идей",
    topicId: "bd-c1-6",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Отказоустойчивость: Репликация против Кодирования стирания (Erasure Coding)»"
  },
  {
    id: "bd-c1-q13",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 13",
    question: "Локальность данных и сетевые аспекты для больших объёмов",
    topicId: "bd-c1-6",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Виды репликации и принцип локальности данных»"
  },
  {
    id: "bd-c1-q14",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 14",
    question: "Модели согласованности на высоком уровне (Strong vs Eventual) и их влияние на дизайн",
    topicId: "bd-c1-6",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Strong vs Eventual Consistency и влияние на дизайн (CAP-теорема)»"
  },
  {
    id: "bd-c1-q15",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 15",
    question: "Строковые и колоночные форматы: Parquet, ORC, Avro — когда что выбирать",
    topicId: "bd-c1-7",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Когда выбирать CSV, Avro, Parquet или ORC» + схема"
  },
  {
    id: "bd-c1-q16",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 16",
    question: "Кодеки и кодирования: RLE, dictionary, bit-packing; компрессия vs CPU/IO",
    topicId: "bd-c1-7",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Кодирования (RLE, Dictionary, Bit-Packing) и компромисс Сжатие vs CPU/IO»"
  },
  {
    id: "bd-c1-q17",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 17",
    question: "Векторизированное чтение, память-эффективность; Apache Arrow (в памяти)",
    topicId: "bd-c1-7",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Векторизованное чтение и Apache Arrow в памяти»"
  },
  {
    id: "bd-c1-q18",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 18",
    question: "ACID поверх объектного хранения: Delta Lake, Apache Iceberg, Apache Hudi",
    topicId: "bd-c2-1",
    sectionIndex: 0,
    whereHint: "Блок 8 → Раздел 1: «Сравнение трёх открытых табличных форматов (по слайдам Новикова)»"
  },
  {
    id: "bd-c1-q19",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопрос 19",
    question: "Метаданные, снапшоты, time travel, вакуумирование/компакция",
    topicId: "bd-c2-1",
    sectionIndex: 1,
    whereHint: "Блок 8 → Раздел 2: «Снапшоты, Time Travel, Компакция и Вакуумирование»"
  },
  {
    id: "bd-c1-q20",
    subject: "bd",
    category: "bd-c1",
    sourceLabel: "Коллоквиум №1 (БД)",
    num: "Вопросы 20–21",
    question: "Эволюция схем, разделение prod/dev пространств, Data sharing и открытые форматы метаданных",
    topicId: "bd-c2-1",
    sectionIndex: 2,
    whereHint: "Блок 8 → Раздел 3: «Эволюция схем, разделение DEV/PROD и Data Sharing»"
  },

  // =========================================================================
  // БД — КОЛЛОКВИУМ №2 (6 тем + официальный план раскрытия Новикова)
  // =========================================================================
  {
    id: "bd-c2-q1-1",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 1 • п. 1",
    question: "Табличные уровни: ACID поверх объектного хранения (Delta Lake, Apache Iceberg, Apache Hudi)",
    topicId: "bd-c2-1",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Сравнение трёх открытых табличных форматов (по слайдам Новикова)»"
  },
  {
    id: "bd-c2-q1-2",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 1 • п. 2",
    question: "Табличные уровни: Метаданные, снапшоты, Time Travel, вакуумирование и компакция",
    topicId: "bd-c2-1",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Снапшоты, Time Travel, Компакция и Вакуумирование»"
  },
  {
    id: "bd-c2-q1-3",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 1 • п. 3–4",
    question: "Табличные уровни: Эволюция схем, разделение prod/dev, Data Sharing и открытые метаданные",
    topicId: "bd-c2-1",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Эволюция схем, разделение DEV/PROD и Data Sharing»"
  },
  {
    id: "bd-c2-q2-1",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 2 • п. 1",
    question: "Архитектуры DWH, Data Lake, Lakehouse: сравнение, назначение, стоимость, паттерны",
    topicId: "bd-c2-2",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Почему компании переходят от связки DWH + Data Lake к единому Lakehouse»"
  },
  {
    id: "bd-c2-q2-2",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 2 • п. 2",
    question: "Модель «Бронза / Серебро / Золото» (Medallion); витрины данных",
    topicId: "bd-c2-2",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Модель «Бронза / Серебро / Золото» (Medallion) и Витрины данных» + схема"
  },
  {
    id: "bd-c2-q2-3",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 2 • п. 3–4",
    question: "Критерии выбора архитектуры под SLO и бюджет (и связь с Data Mesh)",
    topicId: "bd-c2-2",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Критерии выбора архитектуры под SLO и бюджет»"
  },
  {
    id: "bd-c2-q3-1",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 3 • п. 1",
    question: "Интеграция и загрузка данных: батч, микробатч, поток и очереди событий",
    topicId: "bd-c2-3",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Батч, Микробатч и Поток + стратегии инкремента»"
  },
  {
    id: "bd-c2-q3-2",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 3 • п. 2",
    question: "Инкрементальные паттерны: append-only, upsert/merge, SCD типы 1/2/3",
    topicId: "bd-c2-3",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Append-only, MERGE и хранение истории измерений (SCD 1 / 2 / 3)»"
  },
  {
    id: "bd-c2-q3-3",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 3 • п. 3",
    question: "CDC на логах БД (Debezium-подход) и через снапшоты",
    topicId: "bd-c2-3",
    sectionIndex: 2,
    whereHint: "Раздел 3: «CDC через логи БД (Debezium) vs Снапшоты и Гибридная загрузка»"
  },
  {
    id: "bd-c2-q3-4",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 3 • п. 4",
    question: "Идемпотентность, дедупликация, упорядочивание (Watermarks)",
    topicId: "bd-c2-3",
    sectionIndex: 3,
    whereHint: "Раздел 4: «Идемпотентность, Дедупликация и Упорядочивание (Watermarks)»"
  },
  {
    id: "bd-c2-q4-1",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 4 • п. 1",
    question: "Роли каталога данных: схемы, версии, локации данных, разрешения",
    topicId: "bd-c2-4",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Роль каталога данных: Технические, Бизнес- и Операционные метаданные»"
  },
  {
    id: "bd-c2-q4-2",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 4 • п. 2",
    question: "Каталоги метаданных: Hive Metastore, AWS Glue, Iceberg/Delta Catalogs, Project Nessie",
    topicId: "bd-c2-4",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Сравнение: Hive Metastore, AWS Glue, Unity / Iceberg Catalogs и Project Nessie»"
  },
  {
    id: "bd-c2-q4-3",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 4 • п. 3–4",
    question: "Линейдж (Lineage), дата-контракты, валидации схем и разделение окружений (DEV/PROD)",
    topicId: "bd-c2-4",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Изоляция сред (DEV / STAGE / PROD), Lineage и Data Contracts»"
  },
  {
    id: "bd-c2-q5-1",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 5 • п. 1–2",
    question: "Партиционирование, сортировка/кластеризация, Z-ordering, Bloom-фильтры, Data Skipping",
    topicId: "bd-c2-5",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Четыре уровня ускорения таблицы: Партиции → Кластеризация/Z-order → Data Skipping → Bloom»"
  },
  {
    id: "bd-c2-q5-2",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 5 • п. 3",
    question: "Компакция, bin-packing, борьба с проблемой «маленьких файлов»",
    topicId: "bd-c2-5",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Проблема маленьких файлов, Компакция и Bin-Packing»"
  },
  {
    id: "bd-c2-q5-3",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 5 • п. 4",
    question: "Показатели эффективности таблиц: селективность, кардинальность, размер файлов",
    topicId: "bd-c2-5",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Кардинальность и Селективность: шпаргалка принятия решений»"
  },
  {
    id: "bd-c2-q6-1",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 6 • п. 1, 3–4",
    question: "Движки поверх озёр: Presto/Trino, Spark SQL, Dremio, MPP; интерактивность vs полный скан",
    topicId: "bd-c2-6",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Сравнение Trino (Presto), Spark SQL и Dremio (по слайдам Новикова)»"
  },
  {
    id: "bd-c2-q6-2",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 6 • п. 1 (Pushdown)",
    question: "Pushdown (проталкивание предикатов/проекций) и векторизация: что ломает pushdown",
    topicId: "bd-c2-6",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Pushdown: 4 уровня отсечения и что ломает проталкивание»"
  },
  {
    id: "bd-c2-q6-3",
    subject: "bd",
    category: "bd-c2",
    sourceLabel: "Коллоквиум №2 (БД)",
    num: "Тема 6 • п. 2",
    question: "Federated queries и Data Virtualization: когда читать на месте, а когда копировать",
    topicId: "bd-c2-6",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Федерация доступа и Data Virtualization: читать на месте или копировать?»"
  },

  // =========================================================================
  // БД — ЛАБОРАТОРНЫЕ РАБОТЫ №1–8 (Устные вопросы защиты Новикова)
  // =========================================================================
  {
    id: "bd-lab-q1",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №1 (БД)",
    num: "Защита ЛР 1",
    question: "PostgreSQL: создание ролей (CREATE ROLE/USER), выдача прав (GRANT), метакоманды psql (\\l, \\c, \\dt, \\d, \\du)",
    topicId: "bd-lab-1",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Роли, базы данных, схемы и массовая загрузка строк» + SQL-шпаргалка ниже"
  },
  {
    id: "bd-lab-q2-1",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №2 (БД)",
    num: "Защита ЛР 2 • ч. 1",
    question: "Логический порядок выполнения SELECT (FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT)",
    topicId: "bd-lab-2",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Почему порядок написания и порядок выполнения SELECT не совпадают» + схема"
  },
  {
    id: "bd-lab-q2-2",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №2 (БД)",
    num: "Защита ЛР 2 • ч. 2",
    question: "Отличия DELETE, TRUNCATE и DROP; UPDATE ... FROM и DELETE ... USING",
    topicId: "bd-lab-2",
    sectionIndex: 1,
    whereHint: "Раздел 2: «CRUD в PostgreSQL: UPDATE ... FROM, DELETE ... USING и TRUNCATE»"
  },
  {
    id: "bd-lab-q2-3",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №2 (БД)",
    num: "Защита ЛР 2 • ч. 3",
    question: "Обычные VIEW vs обновляемые VIEW (WITH CHECK OPTION) vs MATERIALIZED VIEW (REFRESH CONCURRENTLY)",
    topicId: "bd-lab-2",
    sectionIndex: 2,
    whereHint: "Раздел 3: «VIEW vs Updatable VIEW vs MATERIALIZED VIEW»"
  },
  {
    id: "bd-lab-q3-1",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №3 (БД)",
    num: "Защита ЛР 3 • ч. 1",
    question: "Типы индексов PostgreSQL (B-tree, Hash, GIN, GiST, SP-GiST, BRIN) и категории (составной, частичный, покрывающий)",
    topicId: "bd-lab-3",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Шпаргалка по всем 6 типам индексов PostgreSQL»"
  },
  {
    id: "bd-lab-q3-2",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №3 (БД)",
    num: "Защита ЛР 3 • ч. 2",
    question: "Чтение EXPLAIN ANALYZE (Seq Scan, Index Scan, Index Only Scan, Bitmap Scan) и когда индекс НЕ используется",
    topicId: "bd-lab-3",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Чтение плана EXPLAIN ANALYZE и виды сканирования»"
  },
  {
    id: "bd-lab-q4",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №4 (БД)",
    num: "Защита ЛР 4",
    question: "Python + psycopg2: 5 стадий работы с БД, защита от SQL-инъекций (%s), try-except-finally",
    topicId: "bd-lab-4",
    sectionIndex: 0,
    whereHint: "Раздел 1: «5 обязательных стадий работы с PostgreSQL из Python» + пример кода"
  },
  {
    id: "bd-lab-q5-1",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №5 (БД)",
    num: "Защита ЛР 5 • ч. 1",
    question: "Транзакции PostgreSQL: 4 аномалии (Dirty/Non-Repeatable/Phantom/Lost Update) и 4 уровня изоляции",
    topicId: "bd-lab-5",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Матрица уровней изоляции и аномалий в PostgreSQL» + схема"
  },
  {
    id: "bd-lab-q5-2",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №5 (БД)",
    num: "Защита ЛР 5 • ч. 2",
    question: "Свойства ACID vs BASE в NoSQL; BEGIN, COMMIT, ROLLBACK, SAVEPOINT и with в psycopg2",
    topicId: "bd-lab-5",
    sectionIndex: 1,
    whereHint: "Раздел 2: «ACID в SQL против BASE в NoSQL и менеджер контекста with в psycopg2»"
  },
  {
    id: "bd-lab-q6",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №6 (БД)",
    num: "Защита ЛР 6",
    question: "Хранение бинарных данных (BLOB): BYTEA (TOAST) vs Large Objects (OID) vs ФС/S3; psycopg2.Binary()",
    topicId: "bd-lab-6",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Сравнение BYTEA, Large Objects (OID) и внешнего хранилища (ФС / S3)»"
  },
  {
    id: "bd-lab-q7",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №7 (БД)",
    num: "Защита ЛР 7",
    question: "Table Partitioning (RANGE/LIST/HASH), Partition Pruning, правило PRIMARY KEY, DETACH/DROP и обслуживание",
    topicId: "bd-lab-7",
    sectionIndex: 0,
    whereHint: "Выжимка сверху + Раздел 1: «Индексы и обслуживание секционированных таблиц» + SQL-код"
  },
  {
    id: "bd-lab-q8-1",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №8 (БД)",
    num: "Защита ЛР 8 • ч. 1",
    question: "TimescaleDB: гипертаблицы (hypertable), чанки (chunks), chunk pruning, time_bucket() и Continuous Aggregates",
    topicId: "bd-lab-8",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Почему обычный PostgreSQL тормозит на временных рядах, а TimescaleDB — нет»"
  },
  {
    id: "bd-lab-q8-2",
    subject: "bd",
    category: "bd-lab",
    sourceLabel: "Лабораторная №8 (БД)",
    num: "Защита ЛР 8 • ч. 2",
    question: "TimescaleDB: индексы по времени, бэкапы, ограничения и роль Flask REST API",
    topicId: "bd-lab-8",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Индексы, бэкапы, ограничения и роль Flask REST API»"
  },

  // =========================================================================
  // C++ — ЭКЗАМЕНАЦИОННЫЕ БИЛЕТЫ И ООП ЯДРО (Скляренко А.А.)
  // =========================================================================
  {
    id: "cpp-ex-b5-q1",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Билет №5 C++ (экзамен)",
    num: "Вопрос 1 + Задача 4",
    question: "Статические поля и методы класса (static); ограничение числа экземпляров (private конструктор, лимит 3 объекта)",
    topicId: "cpp-oop-2",
    sectionIndex: 0,
    whereHint: "ООП Тема 2 → Раздел 1: «Готовый ответ на Вопрос 1 Билета №5: Статические поля и методы класса»"
  },
  {
    id: "cpp-ex-b5-q2",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Билет №5 C++ (экзамен)",
    num: "Вопрос 2",
    question: "Виртуальные функции, полиморфизм, раннее и позднее связывание, таблица виртуальных функций (vtable/vptr)",
    topicId: "cpp-oop-5",
    sectionIndex: 1,
    whereHint: "ООП Тема 5 → Раздел 2: «Раннее vs Позднее связывание и точный расчёт sizeof с vptr»"
  },
  {
    id: "cpp-ex-b5-full",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Билет №5 C++ (экзамен)",
    num: "Весь Билет №5 (1–5)",
    question: "Полный разбор реального Билета №5 (Вопросы 1–2 + Задачи 3, 4, 5 с готовым C++ кодом)",
    topicId: "cpp-exam-1",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Условие Билета №5 и эталонные краткие ответы на Вопросы 1 и 2» + код Задач 3–5"
  },
  {
    id: "cpp-ex-b9-q1",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Билет №9 C++ (экзамен)",
    num: "Вопрос 1",
    question: "Отношение Агрегация в C++ и UML (отличие от Композиции, ромбы в UML, примеры кода)",
    topicId: "cpp-oop-4",
    sectionIndex: 0,
    whereHint: "ООП Тема 4 → Раздел 1: «Готовый письменный ответ на Вопрос 1 Билета №9: Агрегация в C++ и UML»"
  },
  {
    id: "cpp-ex-b9-q2",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Билет №9 C++ (экзамен)",
    num: "Вопрос 2",
    question: "Конструктор копирования: когда вызывается конструктор копирования, а когда operator=; закрытый/delete конструктор",
    topicId: "cpp-oop-1",
    sectionIndex: 1,
    whereHint: "ООП Тема 1 → Раздел 2: «Когда вызывается конструктор копирования, а когда operator= (Вопрос 2 Билета №9!)»"
  },
  {
    id: "cpp-ex-b9-full",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Билет №9 C++ (экзамен)",
    num: "Весь Билет №9 (1–5)",
    question: "Полный разбор реального Билета №9 (Абстрактный класс, Множество с static-счётчиком, специализация template<>)",
    topicId: "cpp-exam-2",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Тонкий момент Задачи 4...» + готовый код всех задач Билета №9"
  },
  {
    id: "cpp-ex-constructor",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Любой билет C++",
    num: "Задачи 3, 4, 5",
    question: "Универсальный конструктор Задач 3 (UML/полиморфизм), 4 (динамич. память/операторы/static) и 5 (template)",
    topicId: "cpp-exam-3",
    sectionIndex: 0,
    whereHint: "Раздел 1: «План действий на самом экзамене» + 4 готовых скелета кода ниже"
  },
  {
    id: "cpp-ex-antimanual",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Методички C++ и БД",
    num: "20 багов методичек",
    question: "Реестр ошибок и опечаток в методичках кафедры (чтобы не повторить их на экзамене)",
    topicId: "cpp-exam-4",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Полный реестр исправленных ошибок в методичках по C++ и Большим данным»"
  },
  {
    id: "cpp-ex-v3-theory",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Вариант №3 C++ (Скляренко)",
    num: "Вопросы 1, 2 и п. 10",
    question: "Объект, Деструктор (и virtual деструктор), Абстрактный класс: как сделать класс Car абстрактным",
    topicId: "cpp-exam-5",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Теория Варианта №3: Объект, Деструктор и как сделать Car абстрактным»"
  },
  {
    id: "cpp-ex-v3-car",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Вариант №3 C++ (Скляренко)",
    num: "Задание 3 (п. 1–9)",
    question: "UML + Transmission/Car/Lorry: композиция, get/set, static счётчик, operator==, виртуальный Print и полиморфная запись в файл InFile",
    topicId: "cpp-exam-5",
    sectionIndex: 1,
    whereHint: "Раздел 2: «UML-диаграмма и разбор Задания 3 (Car / Lorry / Transmission + InFile)» + код ниже"
  },
  {
    id: "cpp-ex-liquid",
    subject: "cpp",
    category: "cpp-exam",
    sourceLabel: "Экзамен C++ (Задача Анечки)",
    num: "Задача ООП (композиция + virtual)",
    question: "Классы Контейнер (volume), Жидкость (density, name, композиция Container, virtual Drink) и Алкоголь (strength, переопределение Drink + main)",
    topicId: "cpp-exam-5",
    sectionIndex: 2,
    whereHint: "Раздел 3: «Разбор задачи Контейнер — Жидкость — Алкоголь (композиция + полиморфизм)» + код ниже"
  },

  // =========================================================================
  // C++ — ООП ТЕМЫ 1–9 (Промпты Скляренко)
  // =========================================================================
  {
    id: "cpp-oop-q1a",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 1",
    num: "Пункты 1–16 (ч. 1)",
    question: "Классы, абстракция, инкапсуляция, конструкторы, деструктор, this, const, закрытый конструктор копирования",
    topicId: "cpp-oop-1",
    sectionIndex: 0,
    whereHint: "Выжимка сверху + Раздел 1: «Зачем делать конструктор копирования закрытым (private) или = delete?»"
  },
  {
    id: "cpp-oop-q2",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 2",
    num: "Пункты 1–6",
    question: "Дружественные функции и классы (friend), static поля/методы и ограничение числа объектов",
    topicId: "cpp-oop-2",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Готовый ответ на Вопрос 1 Билета №5: Статические поля и методы класса» + код ниже"
  },
  {
    id: "cpp-oop-q3",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 3",
    num: "Пункты 1–7",
    question: "Перегрузка операторов (+, =, [], <<, >>, ++, ==): метод класса vs friend vs внешняя функция, ограничения",
    topicId: "cpp-oop-3",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Таблица всех сигнатур операторов для списывания на черновик экзамена»"
  },
  {
    id: "cpp-oop-q4",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 4",
    num: "Пункты 1–12",
    question: "Умные указатели (unique_ptr, shared_ptr) и UML-отношения (зависимость, ассоциация, агрегация, композиция)",
    topicId: "cpp-oop-4",
    sectionIndex: 0,
    whereHint: "Схема UML-стрелок + Раздел 1: «Готовый письменный ответ на Вопрос 1 Билета №9: Агрегация в C++ и UML»"
  },
  {
    id: "cpp-oop-q5a",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 5",
    num: "Пункты 1–9",
    question: "Наследование (public/protected/private), вызов конструктора родителя, множественное наследование и ромбовидная проблема",
    topicId: "cpp-oop-5",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Модификаторы наследования и Ромбовидная проблема (Diamond Problem)»"
  },
  {
    id: "cpp-oop-q5b",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 5",
    num: "Пункты 10–19",
    question: "Полиморфизм, virtual, vtable/vptr, sizeof объекта, абстрактный класс и интерфейс (отличие)",
    topicId: "cpp-oop-5",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Раннее vs Позднее связывание и точный расчёт sizeof с vptr» + схема vtable"
  },
  {
    id: "cpp-oop-q6a",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 6",
    num: "Пункты 1–7",
    question: "Шаблонные функции и классы (template <typename T>), явная специализация template<> и почему их пишут в .h",
    topicId: "cpp-oop-6",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Почему реализацию шаблонов нельзя уносить в отдельный .cpp файл?» + код Задачи 5"
  },
  {
    id: "cpp-oop-q6b",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 6",
    num: "Пункты 8–10",
    question: "Наследование в шаблонах, перегрузка шаблонов и non-type параметры (template <typename T, int N>)",
    topicId: "cpp-oop-6",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Наследование в шаблонных классах и перегрузка шаблонов»"
  },
  {
    id: "cpp-oop-q7",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 7",
    num: "Пункты 1–12",
    question: "Исключения в C++: try-catch-throw, catch(...), std::exception, what(), раскрутка стека и свой класс исключений",
    topicId: "cpp-oop-7",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Собственный класс исключений и зачем конструктору слово explicit» + код"
  },
  {
    id: "cpp-oop-q8",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 8",
    num: "Пункты 1–10",
    question: "Статические (.a/.lib) и динамические (.so/.dll) библиотеки, пространства имён (namespace) и идиома Pimpl",
    topicId: "cpp-oop-8",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Сравнение статических и динамических библиотек + владение памятью в API»"
  },
  {
    id: "cpp-oop-q9",
    subject: "cpp",
    category: "cpp-oop",
    sourceLabel: "ООП C++ • Тема 9",
    num: "Пункты 1–10",
    question: "Лямбда-функции, списки захвата [=, &, x], mutable, std::function и алгоритмы <algorithm>",
    topicId: "cpp-oop-9",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Стандартные алгоритмы <algorithm> + лямбды вместо ручных циклов»"
  },

  // =========================================================================
  // C++ — ПРОЦЕДУРНЫЙ C++ (Темы 1–8 и Лабы 1–4)
  // =========================================================================
  {
    id: "cpp-p-q1a",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 1 (ЛР 1)",
    num: "Пункты 1–12",
    question: "Классификация языков, компилятор vs интерпретатор, 5 этапов компиляции C++, Debug vs Release",
    topicId: "cpp-p-1",
    sectionIndex: 0,
    whereHint: "Раздел 1: «История C/C++, этапы сборки и отличие от Python»"
  },
  {
    id: "cpp-p-q1b",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 1 (ЛР 1)",
    num: "Пункты 13–19",
    question: "Типы данных C++, переменные, операции, приведение типов, ввод/вывод (cin/cout vs printf/scanf)",
    topicId: "cpp-p-1",
    sectionIndex: 1,
    whereHint: "Раздел 2: «Типы данных, операции и ввод/вывод (iostream vs stdio)»"
  },
  {
    id: "cpp-p-q2",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 2 (ЛР 1)",
    num: "Пункты 1–8",
    question: "Ветвление (if/else, вложенные условия), тернарный оператор ?:, switch-case и типовые ошибки",
    topicId: "cpp-p-2",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Три главные ловушки ветвления, которые спрашивают на зачётах»"
  },
  {
    id: "cpp-p-q3",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 3 (ЛР 1)",
    num: "Пункты 1–10",
    question: "Циклы while, do-while, for, break/continue, вложенные циклы и задача «Лесенка»",
    topicId: "cpp-p-3",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Сравнение трёх видов циклов и лекционная задача «Лесенка»»"
  },
  {
    id: "cpp-p-q4",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 4 (ЛР 1)",
    num: "Пункты 1–4",
    question: "Статические массивы (1D/2D): размещение в памяти, sizeof и базовые алгоритмы обработки",
    topicId: "cpp-p-4",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Инициализация, размер sizeof и почему массивы нельзя присваивать через =»"
  },
  {
    id: "cpp-p-q5",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 5 (ЛР 2)",
    num: "Пункты 1–14",
    question: "Указатели, адресная арифметика, void*, T**, динамическая память (new/delete), висячий указатель, 2D-массивы",
    topicId: "cpp-p-5",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Указатели void*, двойные указатели T** и константность» + схема Stack/Heap"
  },
  {
    id: "cpp-p-q6",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 6 (ЛР 2)",
    num: "Пункты 1–10",
    question: "Си-строки ('\\0'), класс std::string, конвертация, парсинг, сравнение и Unicode",
    topicId: "cpp-p-6",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Главные методы std::string, конвертация чисел и Unicode»"
  },
  {
    id: "cpp-p-q7",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 7 (ЛР 3)",
    num: "Пункты 1–17 + доп.",
    question: "Функции, передача по значению/указателю/ссылке (const T&), перегрузка, рекурсия, .h/.cpp и std::vector",
    topicId: "cpp-p-7",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Аргументы по умолчанию, указатели на функции, рекурсия и защита .h файлов»"
  },
  {
    id: "cpp-p-q8",
    subject: "cpp",
    category: "cpp-proc",
    sourceLabel: "C++ Тема 8 (ЛР 4)",
    num: "Пункты 1–12",
    question: "Текстовые и двоичные файлы: ifstream/ofstream/fstream, getline, get/put, seekg/seekp/tellg/tellp",
    topicId: "cpp-p-8",
    sectionIndex: 0,
    whereHint: "Раздел 1: «Шпаргалка по методам текстового и бинарного чтения/записи»"
  }
];

function run() {
  const raw = fs.readFileSync(KB_PATH, "utf8");
  const sandbox = { window: {} };
  new Function("window", raw)(sandbox.window);
  const kb = sandbox.window.EXAM_KB;
  if (!kb || !Array.isArray(kb.topics)) {
    throw new Error("Не удалось загрузить window.EXAM_KB из " + KB_PATH);
  }

  const topicById = new Map();
  for (const t of kb.topics) {
    topicById.set(t.id, t);
    t.coveredQuestions = [];
    for (const sec of t.sections || []) {
      sec.answersQuestions = [];
    }
  }

  // Валидируем и раскладываем двусторонние связи
  for (const q of QUESTION_MAP) {
    const t = topicById.get(q.topicId);
    if (!t) throw new Error(`Unknown topicId ${q.topicId} for question ${q.id}`);
    const sec = (t.sections || [])[q.sectionIndex];
    if (!sec) {
      throw new Error(`Invalid sectionIndex ${q.sectionIndex} for topic ${q.topicId} (${q.id})`);
    }
    const ref = {
      id: q.id,
      category: q.category,
      sourceLabel: q.sourceLabel,
      num: q.num,
      question: q.question,
      sectionIndex: q.sectionIndex,
      sectionHeading: sec.heading
    };
    sec.answersQuestions.push({
      id: q.id,
      category: q.category,
      sourceLabel: q.sourceLabel,
      num: q.num,
      question: q.question
    });
    t.coveredQuestions.push(ref);
  }

  // Также проверим, что КАЖДЫЙ раздел всех 42 тем имеет хотя бы одну привязку к вопросу
  let unlinkedSections = 0;
  for (const t of kb.topics) {
    (t.sections || []).forEach((s, idx) => {
      if (!s.answersQuestions || s.answersQuestions.length === 0) {
        unlinkedSections++;
        console.warn(`[WARN] Раздел без привязки к вопросу: ${t.id}[${idx}] — ${s.heading}`);
      }
    });
  }

  kb.questionMap = QUESTION_MAP;

  const out =
    "// Автоматически сгенерированная база знаний для подготовки к экзаменам (БД и C++)\n" +
    "window.EXAM_KB = " +
    JSON.stringify(kb, null, 2) +
    ";\n";

  fs.writeFileSync(KB_PATH, out, "utf8");
  console.log(
    `[ok] Обогащено ${QUESTION_MAP.length} официальных вопросов в ${kb.topics.length} темах. Разделов без привязки: ${unlinkedSections}`
  );
}

run();
