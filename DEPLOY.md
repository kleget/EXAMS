# Деплой учебного сайта на VPS и привязка домена (`DEPLOY.md`)

Проект использует встроенную базу данных **SQLite** и нативные модули **Node.js 22+** (`node:sqlite`, `node:crypto`, `node:http`) — внешние СУБД и тяжёлые `npm`-зависимости не требуются.

---

## 1. Подготовка переменных окружения (`.env`)

Скопируй шаблон `.env.example` в `.env` и заполни значения:

```bash
cp .env.example .env
```

Сгенерируй надёжный секрет сессий:

```bash
openssl rand -hex 32
```

Пример боевого `.env` на сервере:

```env
PORT=3000
HOST=127.0.0.1
DB_PATH=./data/app.sqlite
SESSION_SECRET=вставь_сюда_сгенерированный_64_символьный_ключ
INVITE_CODE=VMO31
SESSION_TTL_DAYS=30
COOKIE_SECURE=auto
TRUST_PROXY=true
```

- `INVITE_CODE=VMO31` — защищает регистрацию от случайных ботов из интернета (одногруппники вводят этот код один раз при создании аккаунта). Если оставить `INVITE_CODE=` пустым, поле инвайт-кода скроется и регистрация станет открытой.
- База `data/app.sqlite` создаётся автоматически при первом старте.

---

## 2. Запуск на VPS: два варианта на выбор

### Вариант А (рекомендуется): через Docker Compose в 1 команду

Подходит для любого Linux VPS (Ubuntu / Debian) независимо от установленной в системе версии Node.js.

1. Скопируй проект на сервер (папка `весь_семестр_из_тг_чата_экспорт` автоматически игнорируется через `.dockerignore` и `.gitignore` и на сервер не нужна):
   ```bash
   rsync -av --exclude 'весь_семестр_из_тг_чата_экспорт' --exclude 'data' --exclude 'dist' ./ root@ВАШ_IP:/opt/exams-hub/
   ```
2. Зайди на сервер, создай `.env` и запусти контейнер:
   ```bash
   cd /opt/exams-hub
   cp .env.example .env
   nano .env   # пропиши свой SESSION_SECRET и INVITE_CODE
   mkdir -p data && chown 1000:1000 data
   docker compose up -d --build
   ```
   Сервис поднимется на `127.0.0.1:3000`, а база SQLite будет надёжно храниться на хосте в `/opt/exams-hub/data/app.sqlite`.

---

### Вариант Б (без Docker): Node.js 22+ и `systemd`

1. Установи Node.js 22 LTS на Ubuntu/Debian:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs
   node -v   # должно быть >= v22.5.0
   ```
2. Собери статику (`dist/`) и проверь запуск:
   ```bash
   cd /opt/exams-hub
   npm run build
   ```
3. Создай службу автозапуска `/etc/systemd/system/exams-hub.service`:
   ```ini
   [Unit]
   Description=VMO-31 Study Hub
   After=network.target

   [Service]
   Type=simple
   WorkingDirectory=/opt/exams-hub
   ExecStart=/usr/bin/node /opt/exams-hub/server.js
   Restart=always
   RestartSec=3
   Environment=NODE_ENV=production

   [Install]
   WantedBy=multi-user.target
   ```
4. Включи и запусти службу:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now exams-hub
   sudo systemctl status exams-hub
   ```

---

## 3. Привязка домена и бесплатный HTTPS (SSL)

1. В панели управления твоим доменом (DNS) добавь **A-запись**:
   - Имя: `@` (или поддомен, например `exams`)
   - Значение: `IP_АДРЕС_ТВОЕГО_VPS`
   - Открой порты `80` и `443` в файрволе (`sudo ufw allow 80,443/tcp`).

### Самый простой способ — через Caddy (автоматический SSL за 1 минуту)

```bash
sudo apt install -y caddy
sudo nano /etc/caddy/Caddyfile
```

Впиши всего 3 строки (замени `exams.example.com` на свой домен):

```caddyfile
exams.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Перезапусти Caddy — он сам выпустит и будет продлевать сертификат Let's Encrypt, а сервер автоматически включит флаг `Secure` для `HttpOnly` cookie:

```bash
sudo systemctl reload caddy
```

### Альтернатива — через Nginx + Certbot

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo nano /etc/nginx/sites-available/exams-hub
```

Конфиг `/etc/nginx/sites-available/exams-hub`:

```nginx
server {
    listen 80;
    server_name exams.example.com;

    client_max_body_size 5M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Активируй сайт и выпусти HTTPS-сертификат:

```bash
sudo ln -s /etc/nginx/sites-available/exams-hub /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d exams.example.com
```

---

## 4. Бэкап базы данных и обновление контента

- **Резервная копия всего прогресса пользователей:** достаточно скопировать файл `/opt/exams-hub/data/app.sqlite` (или выполнить `sqlite3 data/app.sqlite ".backup 'backup.sqlite'"`).
- **Обновление материалов сайта:** замени файлы, выполни `npm run build` и перезапусти сервис (`sudo systemctl restart exams-hub` или `docker compose up -d --build`). Хеши статики обновятся автоматически, а прогресс пользователей в `data/app.sqlite` останется нетронутым.
