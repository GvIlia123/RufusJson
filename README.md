# IDEF0 / DFD / ERD Studio

Современный веб-редактор системного моделирования (IDEF0, DFD, ERD), вдохновлённый Ramus и BPwin.

## Архитектура: Two-Way Binding

Любая нейросеть может сгенерировать простейший JSON, и приложение моментально отрисует его в виде правильной IDEF0/DFD/ERD-нотации. При этом пользователь может перетаскивать блоки мышью на Canvas, и координаты в JSON обновятся автоматически.

## Возможности

- **Split-View интерфейс**: слева — JSON-редактор на Monaco, справа — интерактивный Canvas
- **Инженерная рамка (Title Block)**: USED AT, AUTHOR, PROJECT, NOTES, DATE, REV, статусы (WORKING/DRAFT/RECOMMENDED/PUBLICATION), READER, CONTEXT и нижняя секция NODE/TITLE/NUMBER
- **IDEF0 ICOM**: автоматическое распределение стрелок по граням блока (Input → слева, Control → сверху, Output → справа, Mechanism → снизу)
- **Ортогональная маршрутизация (Manhattan routing)** с обходом блоков
- **Drag & Drop** с прилипанием к сетке (snap to grid 20px)
- **Zoom & Pan**: колёсико для масштаба, Alt+тяж или средняя кнопка мыши для панорамы
- **Отмена/повтор** (Ctrl+Z / Ctrl+Y)
- **Удаление** выделенных блоков и связей (Delete)
- **Экспорт** в JSON и PNG, импорт JSON
- **ABC-анализ** функционально-стоимостного характера
- **Валидация IDEF0**: блоки без Input/Control подсвечиваются жёлтым с предупреждением
- **Поддержка нотаций**: IDEF0, DFD, ERD

## Установка и запуск

```bash
npm install
npm run dev
```

Откройте http://localhost:5173.

Для production-сборки:

```bash
npm run build
npm run preview
```

## Структура JSON

```json
{
  "document": {
    "author": "Гвоздев Илья",
    "project": "labwork1",
    "date": "05.04.2026",
    "rev": "05.04.2026",
    "type": "IDEF0",
    "title": "Учёт пациентов офтальмологического кабинета",
    "node": "A-0",
    "status": "WORKING",
    "notes": "1 2 3 4 5 6 7 8 9 10"
  },
  "blocks": [
    {
      "id": "b1",
      "name": "Амбулаторный приём",
      "number": 2,
      "x": 450,
      "y": 280,
      "width": 200,
      "height": 120,
      "cost": 1500,
      "time": "30m"
    }
  ],
  "links": [
    {
      "id": "l1",
      "from": "external",
      "to": "b1",
      "type": "control",
      "label": "СанПиН 2.1.3678-20"
    },
    {
      "id": "l2",
      "from": "b1",
      "to": "b2",
      "type": "output_to_input",
      "label": "Данные о пациенте"
    }
  ]
}
```

### Типы связей (`type`)

| Тип               | Назначение                                    | Сторона входа в блок |
|-------------------|-----------------------------------------------|----------------------|
| `input`           | Входные данные                                | слева                |
| `control`         | Управление (законы, ГОСТы, регламенты)        | сверху               |
| `output`          | Результат, выход                              | справа               |
| `mechanism`       | Механизм (люди, ПО, оборудование)             | снизу                |
| `output_to_input` | Связь между блоками: выход → вход следующего  | левая грань цели     |
| `flow`            | DFD: поток данных                             | —                    |
| `association`     | ERD: связь сущностей                          | —                    |

`from` и `to` — это `id` блока или строка `"external"` для входа/выхода за пределы диаграммы.

## Горячие клавиши

| Клавиша                   | Действие                            |
|---------------------------|-------------------------------------|
| `Ctrl/Cmd + Z`            | Отмена                              |
| `Ctrl/Cmd + Y` или `Ctrl + Shift + Z` | Повтор                  |
| `Delete` / `Backspace`    | Удалить выделенное                  |
| Колёсико мыши             | Масштаб                             |
| `Alt` + тянуть / средняя кнопка | Панорамирование                |

## Стек технологий

- **React 18** + **TypeScript**
- **Vite** — сборка
- **Zustand** — состояние с историей undo/redo (max 50 шагов)
- **Monaco Editor** — JSON-редактор с подсветкой
- **Dagre** — авто-раскладка блоков, у которых не указаны координаты
- **SVG** — рендеринг диаграммы (без зависимостей от Canvas-библиотек)

## Структура проекта

```
src/
├── main.tsx                          # Точка входа
├── App.tsx                           # Корневой компонент
├── styles/global.css                 # Глобальные стили
├── types/index.ts                    # TypeScript-типы документа
├── store/useAppStore.ts              # Zustand-стор + история
├── utils/
│   ├── defaults.ts                   # Дефолтная диаграмма
│   ├── layout.ts                     # Dagre auto-layout
│   ├── routing.ts                    # ⭐ Ортогональная маршрутизация ICOM
│   ├── validation.ts                 # IDEF0-валидация и ABC-анализ
│   └── export.ts                     # Экспорт JSON/PNG
└── components/
    ├── Toolbar/                      # Верхняя панель инструментов
    ├── SplitPane/                    # Делитель JSON / Canvas
    ├── JsonEditor/                   # Monaco-обёртка
    ├── Canvas/                       # Главный SVG-холст
    │   ├── Canvas.tsx                # Контроллер (zoom/pan/drag)
    │   ├── TitleBlock.tsx            # Инженерная рамка
    │   ├── IDEF0Block.tsx            # Блок IDEF0/DFD
    │   ├── ERDBlock.tsx              # Блок ERD (с атрибутами)
    │   └── ArrowLayer.tsx            # Рендер всех связей
    ├── DocumentForm/                 # Модалка свойств документа
    ├── Analysis/                     # Модалка ABC-анализа
    └── StatusBar/                    # Нижняя статус-строка
```

## Автор

Гвоздев Илья · labwork1 · 2026
# RufusJson
