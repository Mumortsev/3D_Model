# 3D_Model

Рабочий репозиторий для создания 3D-моделей с помощью Codex и Forma. Исходный движок [wrong-nebula/forma](https://github.com/wrong-nebula/forma) подключён как Git-подмодуль `forma/` (GPL-3.0-or-later); версия npm закреплена на 0.4.5. Автор движка — wrong-nebula.

## Начало работы

Требуется Node.js 18+ и доступ к npm для первоначальной установки.

```sh
git submodule update --init --recursive
npm install
npm run smoke
```

Проверка создаёт `examples/flange.glb`, `examples/flange.png` и `examples/flange.svg`. Открой PNG для проверки внешнего вида, GLB — в 3D-просмотрщике. Исходники моделей храни в `models/`, результаты — в `exports/`.

## Codex

CLI доступен через `npx --no-install forma`. Для локального Codex при необходимости подключи MCP:

```sh
codex mcp add forma -- npx -y -p forma-3d@0.4.5 forma-3d-mcp
```

В облачном окружении Codex используй CLI и настрой установку npm-зависимостей; интернет при выполнении задач может быть отключён. Перед запуском изучи `forma/SKILL.md` и `forma/docs/`.

## Обновление движка

```sh
git submodule update --remote forma
```

После проверки новой версии согласуй версию в package.json, повтори тест, затем закоммить изменения. Не изменяй исходный движок внутри подмодуля без отдельного форка. Лицензия движка сохранена в `forma/LICENSE`.

Статус: подготовлена конфигурация и тестовый пример; локальный запуск ещё требуется подтвердить.
