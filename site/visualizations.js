// Интерактивные визуальные схемы и SVG-диаграммы для базы знаний (БД + C++)
window.EXAM_VIZ = {
  "bd-chisholm-3v": {
    title: "Интерактивная схема: 7 фаз жизни данных (М. Чисхолм) и Треугольник ценности",
    render: () => `
      <div class="viz-grid-col">
        <div class="viz-pipeline steps-7">
          <div class="viz-step accent-blue"><span class="viz-num">Фаза 1 →</span><b>Capture</b><small>Сбор: покупка, ввод, IoT</small></div>
          <div class="viz-step accent-cyan"><span class="viz-num">Фаза 2 →</span><b>Maintenance</b><small>Очистка и ETL-сведение</small></div>
          <div class="viz-step accent-emerald"><span class="viz-num">Фаза 3 →</span><b>Synthesis</b><small>Индукция и аналитика</small></div>
          <div class="viz-step accent-emerald"><span class="viz-num">Фаза 4 →</span><b>Usage</b><small>Бизнес + проверка закона</small></div>
          <div class="viz-step accent-amber"><span class="viz-num">Фаза 5 →</span><b>Publication</b><small>Отправка вовне (не отозвать!)</small></div>
          <div class="viz-step accent-purple"><span class="viz-num">Фаза 6 →</span><b>Archival</b><small>В холодный архив</small></div>
          <div class="viz-step accent-red"><span class="viz-num">Фаза 7</span><b>Purge</b><small>Полное уничтожение копий</small></div>
        </div>
        <svg viewBox="0 0 820 172" class="viz-svg">
          <rect x="8" y="8" width="804" height="156" rx="12" fill="var(--bg-card)" stroke="var(--border)"/>
          <polygon points="150,30 55,140 245,140" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/>
          <circle cx="150" cy="30" r="6" fill="var(--primary)"/><text x="150" y="21" text-anchor="middle" fill="var(--fg)" font-size="12" font-weight="700">Behaviour (Поведение)</text>
          <circle cx="55" cy="140" r="6" fill="var(--emerald)"/><text x="55" y="156" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">Outcomes (KPI)</text>
          <circle cx="245" cy="140" r="6" fill="var(--amber)"/><text x="245" y="156" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">Experience (Опыты)</text>
          <text x="150" y="104" text-anchor="middle" fill="var(--primary)" font-size="11" font-weight="600">Ценность Big Data</text>
          <line x1="308" y1="24" x2="308" y2="148" stroke="var(--border)" stroke-dasharray="4 4"/>
          <text x="330" y="46" fill="var(--fg)" font-size="13.5" font-weight="700">3 столпа инженерии больших данных:</text>
          <text x="330" y="76" fill="var(--fg-muted)" font-size="12">1. Горизонтальное масштабирование (добавляем серверы в кластер)</text>
          <text x="330" y="104" fill="var(--fg-muted)" font-size="12">2. Отказоустойчивость (поломка узла — штатный режим работы)</text>
          <text x="330" y="132" fill="var(--fg-muted)" font-size="12">3. Локальность данных (код едет к данным, экономим сеть)</text>
        </svg>
      </div>`
  },

  "bd-oltp-olap-disagg": {
    title: "Сравнение архитектур: Shared-Nothing (старая) vs Disaggregated Compute & Storage (современная)",
    render: () => `
      <svg viewBox="0 0 720 220" class="viz-svg">
        <rect x="10" y="12" width="335" height="196" rx="12" fill="rgba(239,68,68,0.06)" stroke="rgba(239,68,68,0.35)"/>
        <text x="177" y="36" text-anchor="middle" fill="#f87171" font-size="13" font-weight="700">Shared-Nothing (1990–2010)</text>
        <text x="177" y="54" text-anchor="middle" fill="var(--fg-muted)" font-size="11">CPU и локальные диски жёстко спаяны в узлах</text>
        <rect x="28" y="72" width="90" height="86" rx="8" fill="var(--bg-card)" stroke="var(--border)"/><text x="73" y="98" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">Узел 1</text><text x="73" y="120" text-anchor="middle" fill="var(--fg-muted)" font-size="10">CPU + RAM</text><text x="73" y="142" text-anchor="middle" fill="#f87171" font-size="10">Лок. диск</text>
        <rect x="132" y="72" width="90" height="86" rx="8" fill="var(--bg-card)" stroke="var(--border)"/><text x="177" y="98" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">Узел 2</text><text x="177" y="120" text-anchor="middle" fill="var(--fg-muted)" font-size="10">CPU + RAM</text><text x="177" y="142" text-anchor="middle" fill="#f87171" font-size="10">Лок. диск</text>
        <rect x="236" y="72" width="90" height="86" rx="8" fill="var(--bg-card)" stroke="var(--border)"/><text x="281" y="98" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">Узел 3</text><text x="281" y="120" text-anchor="middle" fill="var(--fg-muted)" font-size="10">CPU + RAM</text><text x="281" y="142" text-anchor="middle" fill="#f87171" font-size="10">Лок. диск</text>
        <text x="177" y="186" text-anchor="middle" fill="#f87171" font-size="11">Минус: ETL тормозит BI, масштабировать дорого</text>

        <rect x="365" y="12" width="345" height="196" rx="12" fill="rgba(16,185,129,0.07)" stroke="rgba(16,185,129,0.4)"/>
        <text x="537" y="36" text-anchor="middle" fill="#34d399" font-size="13" font-weight="700">Disaggregated Storage (Lakehouse)</text>
        <text x="537" y="54" text-anchor="middle" fill="var(--fg-muted)" font-size="11">Эластичные пулы Compute над единым S3</text>
        <rect x="382" y="68" width="96" height="44" rx="8" fill="var(--bg-card)" stroke="var(--primary)"/><text x="430" y="88" text-anchor="middle" fill="var(--primary)" font-size="11" font-weight="700">Trino (BI)</text><text x="430" y="103" text-anchor="middle" fill="var(--fg-muted)" font-size="9">секунды</text>
        <rect x="490" y="68" width="96" height="44" rx="8" fill="var(--bg-card)" stroke="#fbbf24"/><text x="538" y="88" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">Spark (ETL)</text><text x="538" y="103" text-anchor="middle" fill="var(--fg-muted)" font-size="9">вкл. на ночь</text>
        <rect x="598" y="68" width="96" height="44" rx="8" fill="var(--bg-card)" stroke="var(--amber)"/><text x="646" y="88" text-anchor="middle" fill="var(--amber)" font-size="11" font-weight="700">ML / AI</text><text x="646" y="103" text-anchor="middle" fill="var(--fg-muted)" font-size="9">GPU пул</text>
        <line x1="430" y1="112" x2="490" y2="138" stroke="#34d399" stroke-width="1.5"/>
        <line x1="538" y1="112" x2="538" y2="138" stroke="#34d399" stroke-width="1.5"/>
        <line x1="646" y1="112" x2="586" y2="138" stroke="#34d399" stroke-width="1.5"/>
        <rect x="380" y="138" width="315" height="46" rx="9" fill="var(--emerald-soft)" stroke="var(--emerald)" stroke-width="1.5"/>
        <text x="537" y="159" text-anchor="middle" fill="var(--fg)" font-size="11.5" font-weight="700">Объектное хранилище S3 (Parquet + Iceberg/Delta)</text>
        <text x="537" y="175" text-anchor="middle" fill="var(--emerald)" font-size="9">1 копия данных • дешёвое хранение • гибкий скейлинг</text>
      </svg>`
  },

  "bd-star-snowflake-vault": {
    title: "Три аналитические модели данных: Звезда vs Снежинка vs Data Vault 2.0",
    render: () => `
      <div class="viz-three-cards">
        <div class="viz-mini-card">
          <div class="viz-badge blue">Star Schema (Звезда)</div>
          <div class="viz-ascii">      [Dim_Date]
          │
[Dim_User]─┼─[FACT_SALES]─[Dim_Product]
          │   (amount, qty)</div>
          <p>Измерения <b>денормализованы в 1 шаг</b>. Минимум <code>JOIN</code> → самая быстрая модель для BI-витрин!</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge cyan">Snowflake (Снежинка)</div>
          <div class="viz-ascii">[FACT_SALES] ── [Dim_Product]
                    └── [Dim_Category]
                            └── [Dim_Dept]</div>
          <p>Измерения <b>нормализованы</b> в цепочки таблиц. Меньше дублей на диске, но больше <code>JOIN</code> и медленнее запросы.</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge purple">Data Vault 2.0</div>
          <div class="viz-ascii">[Sat_User_Hist]     [Sat_Order_Status]
      │                     │
  [HUB_USER] ──[LINK_SALE]── [HUB_ORDER]</div>
          <p><b>Hub</b> (бизнес-ключ) + <b>Link</b> (связь M:N) + <b>Satellite</b> (вся история атрибутов). Идеален для аудита и 30+ источников.</p>
        </div>
      </div>`
  },

  "bd-schema-compat": {
    title: "Визуальная шпаргалка: чтобы никогда не перепутать Backward, Forward и Full совместимость",
    render: () => `
      <div class="viz-three-cards">
        <div class="viz-mini-card">
          <div class="viz-badge emerald">Backward (Обратная)</div>
          <div class="viz-formula">Данные <b>v1 (старые)</b> → Читатель <b>v2 (НОВЫЙ)</b></div>
          <p>Новый код понимает старые файлы. <b>Разрешено:</b> удалять поля или добавлять поля с <code>default</code>. <i>Обновляем сначала читателей!</i></p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge amber">Forward (Прямая)</div>
          <div class="viz-formula">Данные <b>v2 (НОВЫЕ)</b> → Читатель <b>v1 (старый)</b></div>
          <p>Старый код не падает на новых данных. <b>Разрешено:</b> добавлять поля (старый их игнорирует). <i>Обновляем сначала писателей!</i></p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge blue">Full (Полная)</div>
          <div class="viz-formula"><b>v1 ↔ v2</b> (работает в обе стороны!)</div>
          <p><b>Разрешено:</b> добавлять и удалять <i>только опциональные поля с default</i>. Сервисы обновляются в любом порядке.</p>
        </div>
      </div>`
  },

  "bd-hdfs-vs-s3": {
    title: "Архитектура HDFS (NameNode + блоки 128 МБ) против Объектного хранилища S3",
    render: () => `
      <svg viewBox="0 0 780 190" class="viz-svg">
        <rect x="10" y="10" width="350" height="170" rx="12" fill="var(--bg-card)" stroke="var(--border)"/>
        <text x="185" y="32" text-anchor="middle" fill="var(--primary)" font-size="13" font-weight="700">HDFS (Распределённая ФС)</text>
        <rect x="110" y="44" width="150" height="36" rx="7" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="185" y="66" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">NameNode (дерево в RAM)</text>
        <rect x="26" y="104" width="98" height="58" rx="7" fill="var(--bg-elev)" stroke="var(--border)"/><text x="75" y="124" text-anchor="middle" fill="var(--fg)" font-size="11">DataNode 1</text><text x="75" y="144" text-anchor="middle" fill="var(--emerald)" font-size="10">[B1: 128MB] [B2]</text>
        <rect x="136" y="104" width="98" height="58" rx="7" fill="var(--bg-elev)" stroke="var(--border)"/><text x="185" y="124" text-anchor="middle" fill="var(--fg)" font-size="11">DataNode 2</text><text x="185" y="144" text-anchor="middle" fill="var(--emerald)" font-size="10">[B1] [B3: 128MB]</text>
        <rect x="246" y="104" width="98" height="58" rx="7" fill="var(--bg-elev)" stroke="var(--border)"/><text x="295" y="124" text-anchor="middle" fill="var(--fg)" font-size="11">DataNode 3</text><text x="295" y="144" text-anchor="middle" fill="var(--emerald)" font-size="10">[B2] [B3] [B1]</text>

        <rect x="378" y="10" width="392" height="170" rx="12" fill="var(--bg-card)" stroke="var(--border)"/>
        <text x="574" y="32" text-anchor="middle" fill="var(--emerald)" font-size="13" font-weight="700">Object Storage (S3 / GCS / Azure Blob)</text>
        <text x="574" y="52" text-anchor="middle" fill="var(--fg-muted)" font-size="11">HTTP REST API (GET / PUT) • Плоский Bucket + Key</text>
        <rect x="396" y="68" width="356" height="92" rx="9" fill="var(--emerald-soft)" stroke="var(--emerald)"/>
        <text x="574" y="92" text-anchor="middle" fill="var(--fg)" font-size="11.5" font-weight="700">Объект = [Key] + [Metadata] + [Immutable Bytes]</text>
        <text x="574" y="116" text-anchor="middle" fill="var(--fg-muted)" font-size="10">s3://analytics-prod/orders/dt=2026-11-20/part-01.parquet</text>
        <text x="574" y="142" text-anchor="middle" fill="var(--amber)" font-size="10">Нельзя менять байты внутри — только писать новый объект!</text>
      </svg>`
  },

  "bd-rep-vs-ec": {
    title: "Расход дисков при отказоустойчивости: 3x Репликация (300%) vs Erasure Coding 10+4 (140%)",
    render: () => `
      <div class="viz-two-cards">
        <div class="viz-mini-card">
          <div class="viz-badge amber">Репликация 3x (300% места)</div>
          <div class="viz-bars">
            <span class="vbar blue">Копия 1 (10 ТБ)</span>
            <span class="vbar blue">Копия 2 (10 ТБ)</span>
            <span class="vbar blue">Копия 3 (10 ТБ)</span>
          </div>
          <p>На <b>10 ТБ</b> полезных данных тратим <b>30 ТБ</b> дисков. Быстрое чтение и мгновенное восстановление (подходит для горячих данных).</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge emerald">Erasure Coding k=10, m=4 (всего 140% места!)</div>
          <div class="viz-ec-blocks">
            <span class="ec-d">D1</span><span class="ec-d">D2</span><span class="ec-d">D3</span><span class="ec-d">D4</span><span class="ec-d">D5</span>
            <span class="ec-d">D6</span><span class="ec-d">D7</span><span class="ec-d">D8</span><span class="ec-d">D9</span><span class="ec-d">D10</span>
            <span class="ec-p">P1</span><span class="ec-p">P2</span><span class="ec-p">P3</span><span class="ec-p">P4</span>
          </div>
          <p>На <b>10 ТБ</b> данных тратим всего <b>14 ТБ</b> (10 кусков + 4 блока чётности). Выдерживает гибель <b>любых 4 серверов</b>, но тратит CPU и сеть при сборке.</p>
        </div>
      </div>`
  },

  "bd-row-vs-columnar": {
    title: "Физическая раскладка на диске: Построчный файл (Avro/CSV) vs Колоночный (Parquet/ORC)",
    render: () => `
      <div class="viz-two-cards">
        <div class="viz-mini-card">
          <div class="viz-badge amber">Построчно (Avro / CSV / OLTP)</div>
          <div class="viz-byte-strip">
            <span class="b-id">1</span><span class="b-nm">Иван</span><span class="b-ct">RU</span><span class="b-pr">500</span>
            <span class="b-id">2</span><span class="b-nm">Анна</span><span class="b-ct">RU</span><span class="b-pr">900</span>
          </div>
          <p>Удобно дописать 1 событие целиком (Kafka, CDC). Но ради <code>SUM(price)</code> диск вынужден тащить все имена и поля!</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge emerald">Колоночно (Parquet Row Group + Footer)</div>
          <div class="viz-byte-strip">
            <span class="b-id">1</span><span class="b-id">2</span>
            <span class="b-nm">Иван</span><span class="b-nm">Анна</span>
            <span class="b-ct">RU×2 (RLE)</span>
            <span class="b-pr highlight">500</span><span class="b-pr highlight">900</span>
            <span class="b-ft">Footer min/max</span>
          </div>
          <p>Запрос <code>SUM(price)</code> читает <b>только блок цены</b> + однородные столбцы сжимаются Dictionary/RLE в 5–10 раз!</p>
        </div>
      </div>`
  },

  "bd-table-formats": {
    title: "Как устроены метаданные в трёх форматах Lakehouse: Delta Lake vs Iceberg vs Hudi",
    render: () => `
      <div class="viz-three-cards">
        <div class="viz-mini-card">
          <div class="viz-badge blue">Delta Lake (Databricks)</div>
          <div class="viz-ascii">mytable/
 ├── _delta_log/
 │    ├── 000001.json (add/remove)
 │    └── 000010.checkpoint.parquet
 └── part-001.parquet</div>
          <p>Журнал JSON-операций + Parquet-чекпоинт каждые 10 коммитов. Родной для <b>Apache Spark</b>.</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge cyan">Apache Iceberg (Netflix)</div>
          <div class="viz-ascii">Catalog (CAS pointer)
 └── v3.metadata.json
      └── snap-87.avro (manifest list)
           └── manifest.avro (min/max)
                └── data.parquet</div>
          <p>Дерево манифестов + <b>Hidden Partitioning</b> (эволюция партиций без перезаписи ТБ!) + любой движок.</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge purple">Apache Hudi (Uber)</div>
          <div class="viz-ascii">COW (под чтение):
  UPDATE ──► новый base.parquet
MOR (под частые CDC upsert):
  base.parquet + delta.avro (логи)
  + Индекс [ключ ──► file_group]</div>
          <p>Встроенный индекс ключей и режим <b>Merge-on-Read</b> для быстрых потоковых обновлений.</p>
        </div>
      </div>`
  },

  "bd-medallion-lakehouse": {
    title: "Медальонная архитектура Lakehouse: Bronze → Silver → Gold → Data Marts",
    render: () => `
      <div class="viz-pipeline">
        <div class="viz-step accent-amber"><span class="viz-num">Источники</span><b>OLTP, Kafka, IoT</b><small>Сырые события и логи</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-amber"><span class="viz-num">BRONZE</span><b>Сырой слой (Raw)</b><small>Как есть + дубли (полная история для пересчёта!)</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-cyan"><span class="viz-num">SILVER</span><b>Очищенный слой</b><small>Дедупликация, типы, единая схема, обогащение</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-emerald"><span class="viz-num">GOLD</span><b>Бизнес-витрины</b><small>Агрегаты KPI и Data Marts для BI (Продажи, HR)</small></div>
      </div>`
  },

  "bd-cdc-scd": {
    title: "Конвейер Log-based CDC (Debezium) и отличие SCD Type 1 / Type 2 / Type 3",
    render: () => `
      <div class="viz-grid-col">
        <div class="viz-pipeline">
          <div class="viz-step accent-blue"><b>PostgreSQL</b><small>WAL (wal_level=logical)</small></div>
          <div class="viz-arrow">→</div>
          <div class="viz-step accent-purple"><b>Debezium</b><small>Читает лог без нагрузки SELECT: op, before, after</small></div>
          <div class="viz-arrow">→</div>
          <div class="viz-step accent-amber"><b>Apache Kafka</b><small>Партиция по id (порядок + replay)</small></div>
          <div class="viz-arrow">→</div>
          <div class="viz-step accent-emerald"><b>MERGE в Lakehouse</b><small>Идемпотентный upsert / SCD 2</small></div>
        </div>
        <div class="viz-three-cards">
          <div class="viz-mini-card"><b>SCD 1 (Перезапись):</b> <code>city = 'Москва'</code> затирает старый <code>'Ростов'</code>. Истории нет.</div>
          <div class="viz-mini-card"><b>SCD 2 (Версии строк):</b> старой строке ставим <code>valid_to, is_current=0</code> + вставляем новую строку с <code>is_current=1</code>!</div>
          <div class="viz-mini-card"><b>SCD 3 (Две колонки):</b> в одной строке храним <code>current_city='Москва'</code> и <code>prev_city='Ростов'</code>.</div>
        </div>
      </div>`
  },

  "bd-catalog-nessie": {
    title: "Project Nessie («Git для данных»): изоляция DEV и PROD без копирования терабайтов",
    render: () => `
      <svg viewBox="0 0 700 165" class="viz-svg">
        <rect x="10" y="10" width="680" height="145" rx="12" fill="var(--bg-elev)" stroke="var(--border)"/>
        <line x1="60" y1="55" x2="620" y2="55" stroke="#34d399" stroke-width="3"/>
        <circle cx="110" cy="55" r="8" fill="#34d399"/><text x="110" y="36" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">main: snap_1</text>
        <circle cx="260" cy="55" r="8" fill="#34d399"/><text x="260" y="36" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">snap_2 (PROD)</text>
        <path d="M 260 55 C 300 55, 310 115, 360 115 L 490 115 C 540 115, 550 55, 590 55" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-dasharray="5 3"/>
        <circle cx="425" cy="115" r="8" fill="var(--primary)"/><text x="425" y="140" text-anchor="middle" fill="var(--primary)" font-size="11" font-weight="700">ветка dev (0 байт копий! Тест ETL)</text>
        <circle cx="590" cy="55" r="9" fill="#fbbf24"/><text x="590" y="36" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">MERGE в main</text>
      </svg>`
  },

  "bd-zorder-bloom": {
    title: "Обычная сортировка vs Z-ordering (кривая Мортона) и принцип Bloom-фильтра",
    render: () => `
      <div class="viz-two-cards">
        <div class="viz-mini-card">
          <div class="viz-badge cyan">Z-ordering по 2 колонкам (X, Y)</div>
          <svg viewBox="0 0 270 112" class="viz-svg">
            <polyline points="45,25 100,25 45,65 100,65 165,25 220,25 165,65 220,65" fill="none" stroke="var(--primary)" stroke-width="2.5"/>
            <circle cx="45" cy="25" r="4" fill="var(--emerald)"/><circle cx="100" cy="25" r="4" fill="var(--emerald)"/>
            <circle cx="45" cy="65" r="4" fill="var(--emerald)"/><circle cx="100" cy="65" r="4" fill="var(--emerald)"/>
            <circle cx="165" cy="25" r="4" fill="var(--amber)"/><circle cx="220" cy="25" r="4" fill="var(--amber)"/>
            <circle cx="165" cy="65" r="4" fill="var(--amber)"/><circle cx="220" cy="65" r="4" fill="var(--amber)"/>
            <text x="72" y="96" text-anchor="middle" fill="var(--emerald)" font-size="10">Файл 1 (квадрант А)</text>
            <text x="192" y="96" text-anchor="middle" fill="var(--amber)" font-size="10">Файл 2 (квадрант Б)</text>
          </svg>
          <p>Переплетает биты 2–4 колонок: Data Skipping отсекает лишние файлы при фильтре по <b>любой</b> из них!</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge purple">Bloom-фильтр файла (битовый массив)</div>
          <div class="viz-ec-blocks">
            <span class="ec-d">0</span><span class="ec-p">1</span><span class="ec-d">0</span><span class="ec-d">0</span>
            <span class="ec-p">1</span><span class="ec-d">0</span><span class="ec-d">0</span><span class="ec-p">1</span>
          </div>
          <p>Проверяем <code>k=3</code> хеша от искомого UUID:<br>• Хоть один бит <code>0</code> → элемента <b>100% НЕТ</b> (пропускаем файл!).<br>• Все биты <code>1</code> → вероятно есть (возможен False Positive, но 0% потерь).</p>
        </div>
      </div>`
  },

  "bd-mpp-pushdown": {
    title: "Воронка отсечения Pushdown в MPP-движках (Trino / Spark / Dremio): с 1.2 ГБ до 90 МБ!",
    render: () => `
      <div class="viz-pipeline">
        <div class="viz-step accent-blue"><span class="viz-num">Уровень 1</span><b>Партиции</b><small>Отсекаем папки старых месяцев</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-cyan"><span class="viz-num">Уровень 2</span><b>Файлы / Row Groups</b><small>Отсекаем по min/max в Footer</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-purple"><span class="viz-num">Уровень 3</span><b>Колонки</b><small>Читаем только 3 столбца из 40</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-emerald"><span class="viz-num">Уровень 4</span><b>Строки + LIMIT</b><small>Векторный батч 1024 в кэше CPU</small></div>
      </div>`
  },

  "bd-pg-select-order": {
    title: "Настоящий порядок выполнения SQL-запроса SELECT внутри СУБД (вопрос защиты Лаб 2!)",
    render: () => `
      <div class="viz-pipeline steps-7">
        <div class="viz-step accent-blue"><span class="viz-num">1</span><b>FROM / JOIN</b></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-cyan"><span class="viz-num">2</span><b>WHERE</b><small>до агрегации!</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-purple"><span class="viz-num">3</span><b>GROUP BY</b></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-amber"><span class="viz-num">4</span><b>HAVING</b><small>фильтр групп</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-emerald"><span class="viz-num">5</span><b>SELECT</b><small>алиасы AS</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-emerald"><span class="viz-num">6</span><b>DISTINCT</b></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-blue"><span class="viz-num">7</span><b>ORDER BY</b></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-red"><span class="viz-num">8</span><b>LIMIT</b></div>
      </div>`
  },

  "bd-indexes-comparison": {
    title: "Сравнение размера и структуры индексов на 1 млрд строк логов (80 ГБ таблица)",
    render: () => `
      <div class="viz-three-cards">
        <div class="viz-mini-card">
          <div class="viz-badge red">Seq Scan (без индекса)</div>
          <div class="viz-formula">Читает 80 ГБ • ~30+ сек</div>
          <p>Перебирает каждую страницу таблицы подряд. Выгоден только на крошечных таблицах или когда нужно &gt;30% строк.</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge blue">B-tree индекс</div>
          <div class="viz-formula">Весит ~17 ГБ • 0.1–1 мс</div>
          <p>Дерево поиска <code>O(log N)</code> для любых уникальных ключей, равенств, диапазонов и <code>ORDER BY</code>.</p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge emerald">BRIN индекс (по времени)</div>
          <div class="viz-formula">Весит ~3 МБ! • 10–50 мс</div>
          <p>Хранит только <code>min/max</code> на блок из 128 страниц диска. В <b>5000 раз меньше</b> B-tree на растущих по времени рядах!</p>
        </div>
      </div>`
  },

  "bd-isolation-matrix": {
    title: "Шпаргалка по транзакциям PostgreSQL: SAVEPOINT и 3 реальных уровня изоляции",
    render: () => `
      <div class="viz-two-cards">
        <div class="viz-mini-card">
          <div class="viz-badge blue">Частичный откат через SAVEPOINT</div>
          <div class="viz-ascii">BEGIN;
  UPDATE salary * 1.1;        -- останется!
  SAVEPOINT sp1;
  UPDATE bonus + 50000;       -- отменим!
  ROLLBACK TO sp1;
COMMIT;</div>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge emerald">Изоляция в PostgreSQL (MVCC)</div>
          <p>• <b>READ COMMITTED (default):</b> грязных чтений НЕТ.<br>• <b>REPEATABLE READ:</b> в Postgres защищает сразу и от Non-Repeatable, и от Phantom Read!<br>• <b>SERIALIZABLE:</b> полная защита от всех аномалий и Lost Update.</p>
        </div>
      </div>`
  },

  "bd-partition-hypertable": {
    title: "Отсечение секций (Partition / Chunk Pruning) в PostgreSQL и TimescaleDB",
    render: () => `
      <div class="viz-pipeline">
        <div class="viz-step"><span class="viz-num">Пропущен</span><b>Chunk Q1</b><small>янв–мар (0 I/O)</small></div>
        <div class="viz-step accent-emerald"><span class="viz-num">ЧИТАЕМ!</span><b>Chunk Q2</b><small>WHERE date IN мая (индекс в RAM)</small></div>
        <div class="viz-step"><span class="viz-num">Пропущен</span><b>Chunk Q3</b><small>июл–сен (0 I/O)</small></div>
        <div class="viz-step"><span class="viz-num">Пропущен</span><b>Chunk Q4</b><small>окт–дек (0 I/O)</small></div>
      </div>`
  },

  "cpp-compilation-pipeline": {
    title: "5 этапов сборки программы на C++ (от исходника до запуска в ОС)",
    render: () => `
      <div class="viz-pipeline steps-5">
        <div class="viz-step accent-blue"><span class="viz-num">1</span><b>Препроцессор</b><small>Раскрывает #include и #define</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-cyan"><span class="viz-num">2</span><b>Компилятор</b><small>Проверка типов → код ASM (.s)</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-purple"><span class="viz-num">3</span><b>Ассемблер</b><small>Машинный код модуля (.o / .obj)</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-amber"><span class="viz-num">4</span><b>Линковщик</b><small>Склеивает все .o и библиотеки в .exe</small></div>
        <div class="viz-arrow">→</div>
        <div class="viz-step accent-emerald"><span class="viz-num">5</span><b>ОС / Запуск</b><small>Загрузка в RAM и вызов main()</small></div>
      </div>`
  },

  "cpp-stack-vs-heap": {
    title: "Карта памяти C++: Стек vs Куча (Heap) и зубчатый массив int** с лекции Скляренко",
    render: () => `
      <svg viewBox="0 0 700 185" class="viz-svg">
        <rect x="12" y="12" width="215" height="161" rx="11" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="119" y="34" text-anchor="middle" fill="var(--primary)" font-size="13" font-weight="700">СТЕК (Stack — автоочистка)</text>
        <rect x="30" y="50" width="178" height="36" rx="6" fill="var(--bg-card)" stroke="var(--border)"/>
        <text x="119" y="72" text-anchor="middle" fill="var(--fg)" font-size="11">int n = 3; (4 байта)</text>
        <rect x="30" y="98" width="178" height="42" rx="6" fill="var(--bg-card)" stroke="var(--primary)"/>
        <text x="119" y="117" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">int** matrix (8 байт)</text>
        <text x="119" y="132" text-anchor="middle" fill="var(--fg-muted)" font-size="10">хранит адрес 0x7F00</text>

        <rect x="260" y="12" width="428" height="161" rx="11" fill="rgba(251,191,36,0.07)" stroke="#fbbf24"/>
        <text x="474" y="34" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="700">КУЧА (Heap — ручной new[] и delete[]!)</text>
        <rect x="280" y="55" width="110" height="98" rx="7" fill="var(--bg-card)" stroke="#fbbf24"/>
        <text x="335" y="74" text-anchor="middle" fill="#fbbf24" font-size="10" font-weight="700">0x7F00 (int*[3])</text>
        <text x="335" y="95" text-anchor="middle" fill="var(--fg)" font-size="11">matrix[0] ──►</text>
        <text x="335" y="118" text-anchor="middle" fill="var(--fg)" font-size="11">matrix[1] ──►</text>
        <text x="335" y="141" text-anchor="middle" fill="var(--fg)" font-size="11">matrix[2] ──►</text>

        <line x1="208" y1="118" x2="280" y2="100" stroke="var(--primary)" stroke-width="2"/>
        <rect x="415" y="55" width="245" height="26" rx="5" fill="rgba(16,185,129,0.15)" stroke="#34d399"/><text x="537" y="72" text-anchor="middle" fill="var(--fg)" font-size="11">[ 12 | -5 | 8 | 3 ] (длина 4)</text>
        <rect x="415" y="91" width="130" height="26" rx="5" fill="rgba(16,185,129,0.15)" stroke="#34d399"/><text x="480" y="108" text-anchor="middle" fill="var(--fg)" font-size="11">[ 7 | 4 ] (длина 2)</text>
        <rect x="415" y="127" width="258" height="26" rx="5" fill="rgba(16,185,129,0.15)" stroke="#34d399"/><text x="544" y="144" text-anchor="middle" fill="var(--fg)" font-size="11">[ 19 | 2 | 0 | -11 | 6 ] (длина 5)</text>
      </svg>`
  },

  "cpp-rule-of-three": {
    title: "Почему без «Правила трёх» программа с динамической памятью падает (Shallow vs Deep Copy)",
    render: () => `
      <div class="viz-two-cards">
        <div class="viz-mini-card">
          <div class="viz-badge red">Поверхностная копия (по умолчанию — КРАШ!)</div>
          <div class="viz-ascii">a.data ───┐
          ├──► [ 10 | 20 | 30 ] (один массив в куче!)
b.data ───┘</div>
          <p>При выходе из блока сначала <code>~b()</code> делает <code>delete[]</code>, а следом <code>~a()</code> делает повторный <code>delete[]</code> того же адреса → <b>аварийное падение!</b></p>
        </div>
        <div class="viz-mini-card">
          <div class="viz-badge emerald">Глубокая копия (Правило трёх — НАДЁЖНО!)</div>
          <div class="viz-ascii">a.data ──────► [ 10 | 20 | 30 ] (буфер А)
b.data ──────► [ 10 | 20 | 30 ] (отдельный буфер Б!)</div>
          <p>Пишем свои: <b>1) Деструктор</b> + <b>2) Конструктор копирования</b> + <b>3) <code>operator=</code></b> (с проверкой <code>if (this == &amp;other)</code>).</p>
        </div>
      </div>`
  },

  "cpp-uml-relations": {
    title: "Шпаргалка по стрелкам UML для Вопроса 1 и Задачи 3 экзамена по C++",
    render: () => `
      <svg viewBox="0 0 800 205" class="viz-svg">
        <rect x="8" y="8" width="784" height="189" rx="12" fill="var(--bg-card)" stroke="var(--border)"/>
        <text x="28" y="34" fill="var(--fg)" font-size="13" font-weight="700">Запомни разницу ромбов и стрелок UML (ромб ВСЕГДА рисуется у «ЦЕЛОГО» контейнера!):</text>

        <text x="28" y="68" fill="var(--primary)" font-size="12" font-weight="700">1. АГРЕГАЦИЯ (пустой ромб):</text>
        <rect x="240" y="50" width="110" height="26" rx="5" fill="var(--bg-elev)" stroke="var(--primary)"/><text x="295" y="67" text-anchor="middle" fill="var(--fg)" font-size="11">Кафедра</text>
        <polygon points="350,63 360,57 370,63 360,69" fill="var(--bg-card)" stroke="var(--primary)" stroke-width="2"/>
        <line x1="370" y1="63" x2="435" y2="63" stroke="var(--primary)" stroke-width="2"/>
        <rect x="435" y="50" width="125" height="26" rx="5" fill="var(--bg-elev)" stroke="var(--primary)"/><text x="497" y="67" text-anchor="middle" fill="var(--fg)" font-size="11">Преподаватель</text>
        <text x="574" y="67" fill="var(--fg-muted)" font-size="11">живёт сам (указатель/ссылка)</text>

        <text x="28" y="112" fill="var(--emerald)" font-size="12" font-weight="700">2. КОМПОЗИЦИЯ (чёрный ромб):</text>
        <rect x="240" y="94" width="110" height="26" rx="5" fill="var(--bg-elev)" stroke="var(--emerald)"/><text x="295" y="111" text-anchor="middle" fill="var(--fg)" font-size="11">Треугольник</text>
        <polygon points="350,107 360,101 370,107 360,113" fill="var(--emerald)" stroke="var(--emerald)" stroke-width="2"/>
        <line x1="370" y1="107" x2="435" y2="107" stroke="var(--emerald)" stroke-width="2"/>
        <rect x="435" y="94" width="125" height="26" rx="5" fill="var(--bg-elev)" stroke="var(--emerald)"/><text x="497" y="111" text-anchor="middle" fill="var(--fg)" font-size="11">Угол (3 шт.)</text>
        <text x="574" y="111" fill="var(--fg-muted)" font-size="11">умирает вместе с целым</text>

        <text x="28" y="156" fill="var(--amber)" font-size="12" font-weight="700">3. НАСЛЕДОВАНИЕ (треугольник):</text>
        <rect x="240" y="138" width="110" height="26" rx="5" fill="var(--bg-elev)" stroke="var(--amber)"/><text x="295" y="155" text-anchor="middle" fill="var(--fg)" font-size="11">LaserPrinter</text>
        <line x1="350" y1="151" x2="421" y2="151" stroke="var(--amber)" stroke-width="2"/>
        <polygon points="435,151 421,143 421,159" fill="var(--bg-card)" stroke="var(--amber)" stroke-width="2"/>
        <rect x="435" y="138" width="125" height="26" rx="5" fill="var(--bg-elev)" stroke="var(--amber)"/><text x="497" y="155" text-anchor="middle" fill="var(--fg)" font-size="11">Printer (Base)</text>
        <text x="574" y="155" fill="var(--fg-muted)" font-size="11">стрелка к родителю! (- # +)</text>
      </svg>`
  },

  "cpp-vtable-vptr": {
    title: "Как работает динамический полиморфизм в памяти C++: скрытый указатель vptr и таблица vtable",
    render: () => `
      <svg viewBox="0 0 720 190" class="viz-svg">
        <rect x="12" y="16" width="185" height="155" rx="10" fill="var(--primary-soft)" stroke="var(--primary)"/>
        <text x="104" y="38" text-anchor="middle" fill="var(--primary)" font-size="12" font-weight="700">Указатель базового типа</text>
        <rect x="28" y="68" width="152" height="54" rx="7" fill="var(--bg-card)" stroke="var(--primary)"/>
        <text x="104" y="90" text-anchor="middle" fill="var(--fg)" font-size="11" font-weight="700">PeripheralDevice* dev</text>
        <text x="104" y="109" text-anchor="middle" fill="var(--fg-muted)" font-size="10">dev-&gt;printInfo()</text>

        <rect x="235" y="16" width="215" height="155" rx="10" fill="rgba(16,185,129,0.08)" stroke="#34d399"/>
        <text x="342" y="38" text-anchor="middle" fill="#34d399" font-size="12" font-weight="700">Объект LaserPrinter в куче</text>
        <rect x="252" y="52" width="180" height="34" rx="6" fill="rgba(251,191,36,0.18)" stroke="#fbbf24"/>
        <text x="342" y="73" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="700">скрытый vptr (ровно 8 байт!)</text>
        <rect x="252" y="94" width="180" height="62" rx="6" fill="var(--bg-card)" stroke="var(--border)"/>
        <text x="342" y="116" text-anchor="middle" fill="var(--fg)" font-size="11">brand = "Kyocera"</text>
        <text x="342" y="138" text-anchor="middle" fill="var(--fg)" font-size="11">tonerPages = 12000</text>

        <rect x="488" y="16" width="220" height="155" rx="10" fill="var(--amber-soft)" stroke="var(--amber)"/>
        <text x="598" y="38" text-anchor="middle" fill="var(--amber)" font-size="12" font-weight="700">vtable класса LaserPrinter</text>
        <text x="598" y="55" text-anchor="middle" fill="var(--fg-muted)" font-size="10">(1 таблица на весь класс!)</text>
        <rect x="504" y="68" width="188" height="28" rx="5" fill="var(--bg-card)" stroke="var(--amber)"/><text x="598" y="86" text-anchor="middle" fill="var(--fg)" font-size="10">[0] &amp;LaserPrinter::~LaserPrinter</text>
        <rect x="504" y="104" width="188" height="28" rx="5" fill="rgba(16,185,129,0.2)" stroke="#34d399"/><text x="598" y="122" text-anchor="middle" fill="#34d399" font-size="10" font-weight="700">[1] &amp;LaserPrinter::printInfo ✓</text>

        <line x1="180" y1="95" x2="252" y2="75" stroke="var(--primary)" stroke-width="2"/>
        <line x1="432" y1="69" x2="504" y2="118" stroke="#fbbf24" stroke-width="2"/>
      </svg>`
  }
};
