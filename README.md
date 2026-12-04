# 3D_Model

Мастерская параметрического 3D-моделирования на [Forma](https://github.com/wrong-nebula/forma). [Открыть галерею](https://mumortsev.github.io/3D_Model/).

Подмодуль `forma/` содержит закреплённый исходный код и документацию движка wrong-nebula. CLI и MCP запускаются из npm-пакета `forma-3d@0.4.5`. Лицензия движка GPL-3.0-or-later находится в `forma/LICENSE`.

## Установка и проверка

Требуется Node.js 18+. В GitHub Actions используется Node.js 24.

```sh
git submodule update --init --recursive
npm ci
npm exec -- forma --version
npm run smoke
npm run mcp:check
```

`smoke` строит фланец из `examples/flange.forma` и создаёт GLB, PNG и SVG в `examples/`. Этот пример взят из документации Forma. `mcp:check` запускает сервер по stdio через официальный MCP SDK, проверяет список инструментов и вызовы `eval`, `inspect`, `export` и `tx` во временном каталоге.

Для подключения к локальному Codex после установки зависимостей выполни из корня репозитория:

```sh
codex mcp add forma -- node "$PWD/node_modules/forma-3d/bin/forma-mcp.mjs"
codex mcp get forma
```

## Демонстрационные модели

| Сложность | Модель | Приёмы Forma |
| --- | --- | --- |
| 1 | Медное кольцо | Тор, гладкие нормали, металлический материал |
| 2 | Монтажная пластина | Семантические фаски, пакетная вырезка отверстий |
| 3 | Керамическая ваза | Вращение профиля с полостью |
| 4 | Зубчатая пара | Эвольвентные зубья, параметрическое размещение |
| 5 | Орбитальный маяк | Семидетальная сцена, трансформации, эмиссия |

## Рабочий процесс

1. Создай `models/имя.forma`. Укажи единицы через `units("mm")` или другую подходящую единицу. Система координат Forma использует Z вверх. GLB экспортируется в метрах с Y вверх.
2. Выполни `npm run models`. Скрипт запускает Forma с `--strict --scene` для каждого файла и создаёт `exports/имя.glb` и изометрический `exports/имя.png`.
3. Проверь габариты, отчёт `WT=ok NM=0 B=0` и PNG. Для сборок запусти `npm exec -- forma lint models/имя.forma`.
4. Чтобы показать модель в галерее, добавь запись в `gallery/catalog.json` с идентификатором, совпадающим с именем файла.
5. Сохрани исходник, GLB и PNG вместе. Справочник доступен через `npm exec -- forma spec` и в [документации подмодуля](https://github.com/wrong-nebula/forma/tree/91b530c3827dd2c85edc5704e29312062acdf361/docs).

## Галерея

```sh
npm run dev
npm run build
npx playwright install chromium
npm run test:gallery
```

В просмотрщике доступно перетаскивание для вращения, колесо или жест двумя пальцами для масштабирования и кнопки управления камерой. Если WebGL недоступен, галерея показывает PNG и оставляет ссылки на оба файла. Для теста с установленным Chromium можно задать `CHROMIUM_PATH`.

Workflow `pages.yml` проверяет CLI, MCP, воспроизводимость экспортов и работу галереи в Chromium, затем публикует сборку из `main` в GitHub Pages. Источник публикации в **Settings → Pages** — **GitHub Actions**.
