# Лаб 4. Приложение на Python + psycopg2 (PEP 249) и GUI Tkinter

**Раздел:** Лабораторные 1–8: PostgreSQL и TimescaleDB  
**Источник:** Лабораторная работа №4 • Стадии взаимодействия приложения с PostgreSQL  
**Приоритет для оценки «3»:** ДОПОЛНИТЕЛЬНО / ОБЗОРНО (Быстрый повтор) • **Время на изучение:** ~15 мин

---

## Главное на тройку (за 60 секунд)

- **Стандарт PEP 249 (Python DB-API 2.0):** единый интерфейс драйверов БД в Python (`psycopg2`, `pg8000`, `sqlite3`) — одинаковые методы `connect()`, `cursor()`, `execute()`, `fetchone()/fetchall()`, `commit()`, `rollback()`, `close()`.
- **Потокобезопасность в psycopg2:** объект `connection` потокобезопасен (можно делить между потоками), а объекты `cursor` — **не потокобезопасны** и не изолированы друг от друга внутри одного соединения.
- **Защита от SQL-инъекций:** параметры передаются ТОЛЬКО вторым аргументом-кортежем `cursor.execute('SELECT * FROM t WHERE id = %s', (user_id,))` — никогда не через `f-строки`!

## Осторожно: ошибки и опечатки в методичках!

- **В методичке/билете (НЕВЕРНО):** В методичке Лаб 4 написан IP localhost как «127.0.0.0», метод «fetcthall()» и «connectio = psycopg2.connect(...)».
  - **Как правильно:** IP петли localhost — 127.0.0.1, метод называется fetchall(), а опечатка connectio вызовет NameError в блоке finally.
  - *Почему важно:* При показе кода преподавателю используй исправленный шаблон выше.

## 5 обязательных стадий работы с PostgreSQL из Python

- **Установка соединения:** `conn = psycopg2.connect(host='127.0.0.1', port=5432, dbname='cloud', user='puser', password='...')`.

- **Создание курсора:** `cur = conn.cursor()` (для гигантских выборок создают именованный *server-side* курсор `conn.cursor(name='big_cur')` и читают пачками через `fetchmany(1000)`, чтобы не переполнить RAM клиента).

- **Выполнение запроса:** `cur.execute(sql, params)` и чтение ответа (`fetchone()` → один кортеж или `None`, `fetchall()` → список кортежей).

- **Фиксация транзакции:** после `INSERT / UPDATE / DELETE` обязательно вызвать `conn.commit()` (в psycopg2 по умолчанию транзакция открывается автоматически и без `commit()` откатится при закрытии!).

- **Освобождение ресурсов в блоке `finally` (или через `with`):** закрыть `cur.close()` и `conn.close()`.

## Примеры кода / SQL

### Чистый и безопасный шаблон CRUD на psycopg2 без багов методички
```python
import psycopg2

conn = None
try:
    conn = psycopg2.connect(
        host="127.0.0.1", port=5432, dbname="cloud", user="puser", password="puserxxx"
    )
    with conn:  # автоматически сделает commit() при успехе или rollback() при исключении!
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO mobile (id, model, price) VALUES (%s, %s, %s)",
                (5, "Pixel 9", 899.0),
            )
            cur.execute("SELECT id, model, price FROM mobile WHERE price > %s", (500.0,))
            for row in cur.fetchall():
                print(row)
except psycopg2.Error as err:
    print("Ошибка БД:", err)
finally:
    if conn is not None:
        conn.close()
```

## Вопросы для самопроверки на экзамене

**1. Почему в cursor.execute() нельзя подставлять пользовательский ввод через f-строку Python?**  
*Ответ:* Это открывает уязвимость SQL-инъекции (пользователь может ввести ' OR 1=1; DROP TABLE...) и ломает экранирование кавычек/спецсимволов. Параметры нужно передавать кортежем через плейсхолдер %s.

**2. Что произойдёт в psycopg2, если выполнить INSERT, НЕ вызвать connection.commit() и закрыть соединение?**  
*Ответ:* По умолчанию autocommit=False, поэтому незафиксированная транзакция автоматически откатится (ROLLBACK) и строка в таблице не сохранится.
