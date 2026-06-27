# SPEC — Dual Phone Chat Web Application

**Версия:** 1.0  
**Дата:** 2026-06-26  
**Основан на:** PRD — Dual Phone Chat Web Application  
**Стек:** React 18 + TypeScript + CSS Modules  

---

## Содержание

1. [Архитектура приложения](#1-архитектура-приложения)
2. [Файловая структура](#2-файловая-структура)
3. [Модель данных](#3-модель-данных)
4. [Управление состоянием](#4-управление-состоянием)
5. [Компоненты](#5-компоненты)
6. [Логика и алгоритмы](#6-логика-и-алгоритмы)
7. [CSS и визуальные токены](#7-css-и-визуальные-токены)
8. [Адаптивность](#8-адаптивность)
9. [Обработка крайних случаев](#9-обработка-крайних-случаев)
10. [Тест-кейсы](#10-тест-кейсы)

---

## 1. Архитектура приложения

```
┌──────────────────────────────────────────────────────────┐
│                        <App />                           │
│  Единое хранилище состояния (useReducer + Context)       │
│                                                          │
│   ┌─────────────────┐      ┌─────────────────┐          │
│   │  <PhoneScreen   │      │  <PhoneScreen   │          │
│   │   screen="s1"/> │      │   screen="s2"/> │          │
│   │                 │      │                 │          │
│   │  ┌───────────┐  │      │  ┌───────────┐  │          │
│   │  │  Header   │  │      │  │  Header   │  │          │
│   │  ├───────────┤  │      │  ├───────────┤  │          │
│   │  │ MessageList│  │      │  │ MessageList│  │          │
│   │  │ (scroll)  │  │      │  │ (scroll)  │  │          │
│   │  ├───────────┤  │      │  ├───────────┤  │          │
│   │  │ InputBar  │  │      │  │ InputBar  │  │          │
│   │  └───────────┘  │      │  └───────────┘  │          │
│   └─────────────────┘      └─────────────────┘          │
│                                                          │
│   ┌──────────────────────────────────────────────────┐  │
│   │           <EditModal /> (portal → body)          │  │
│   └──────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

**Ключевые принципы:**

- Единственный источник истины — контекст `ChatContext` на уровне `<App />`.
- `<PhoneScreen>` — «тупой» контейнер: получает `screenId` и читает/пишет через контекст.
- `<EditModal>` рендерится через `ReactDOM.createPortal` в `document.body`, чтобы blur и z-index не ограничивались родительским `overflow: hidden`.
- Никаких сетевых запросов; никакого `localStorage`.

---

## 2. Файловая структура

```
src/
├── main.tsx                  # точка входа, рендер <App />
├── App.tsx                   # корень, провайдер контекста, глобальный layout
│
├── context/
│   └── ChatContext.tsx        # тип State, тип Action, reducer, Provider, хук useChatContext
│
├── components/
│   ├── PhoneScreen/
│   │   ├── PhoneScreen.tsx    # обёртка-корпус телефона
│   │   └── PhoneScreen.module.css
│   │
│   ├── Header/
│   │   ├── Header.tsx         # аватарка + имя + статус
│   │   └── Header.module.css
│   │
│   ├── MessageList/
│   │   ├── MessageList.tsx    # список + автоскролл
│   │   └── MessageList.module.css
│   │
│   ├── MessageBubble/
│   │   ├── MessageBubble.tsx  # пузырь + контекстное меню
│   │   └── MessageBubble.module.css
│   │
│   ├── InputBar/
│   │   ├── InputBar.tsx       # поле ввода + кнопка
│   │   └── InputBar.module.css
│   │
│   └── EditModal/
│       ├── EditModal.tsx      # модальное окно редактирования
│       └── EditModal.module.css
│
├── types/
│   └── index.ts              # Message, Sender, ScreenId, ChatState
│
└── utils/
    └── id.ts                 # генератор UUID
```

---

## 3. Модель данных

### 3.1 Типы (`src/types/index.ts`)

```typescript
/** Идентификатор экрана-отправителя */
export type ScreenId = "s1" | "s2";

/** Одно сообщение в чате */
export interface Message {
  id: string;          // crypto.randomUUID()
  text: string;        // текст (не пустой)
  sender: ScreenId;    // кто отправил
  timestamp: number;   // Date.now() в момент отправки
  edited: boolean;     // true, если текст менялся хотя бы раз
}

/** Глобальное состояние */
export interface ChatState {
  messages: Message[];
  /** id сообщения, для которого открыто контекстное меню; null = нет */
  activeMenuId: string | null;
  /** id сообщения, которое редактируется; null = модалка закрыта */
  editingId: string | null;
}
```

### 3.2 Константы персонажей

```typescript
// src/context/ChatContext.tsx
export const SCREEN_CONFIG = {
  s1: {
    selfName: "Император Руслан",
    peerName: "ученик",
    peerInitials: "У",
    peerColor: "#6C63FF",
  },
  s2: {
    selfName: "ученик",
    peerName: "Император Руслан",
    peerInitials: "ИР",
    peerColor: "#E05C5C",
  },
} as const;
```

---

## 4. Управление состоянием

### 4.1 Actions

```typescript
type ChatAction =
  | { type: "SEND";    payload: { text: string; sender: ScreenId } }
  | { type: "DELETE";  payload: { id: string } }
  | { type: "EDIT";    payload: { id: string; text: string } }
  | { type: "OPEN_MENU";  payload: { id: string } }
  | { type: "CLOSE_MENU" }
  | { type: "OPEN_EDIT";  payload: { id: string } }
  | { type: "CLOSE_EDIT" };
```

### 4.2 Reducer

```typescript
function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {

    case "SEND":
      return {
        ...state,
        activeMenuId: null,
        messages: [
          ...state.messages,
          {
            id: generateId(),
            text: action.payload.text.trim(),
            sender: action.payload.sender,
            timestamp: Date.now(),
            edited: false,
          },
        ],
      };

    case "DELETE":
      return {
        ...state,
        activeMenuId: null,
        messages: state.messages.filter(m => m.id !== action.payload.id),
      };

    case "EDIT":
      return {
        ...state,
        editingId: null,
        activeMenuId: null,
        messages: state.messages.map(m =>
          m.id === action.payload.id
            ? { ...m, text: action.payload.text.trim(), edited: true }
            : m
        ),
      };

    case "OPEN_MENU":
      // Если меню уже открыто для этого id — закрыть (toggle)
      return {
        ...state,
        activeMenuId:
          state.activeMenuId === action.payload.id ? null : action.payload.id,
      };

    case "CLOSE_MENU":
      return { ...state, activeMenuId: null };

    case "OPEN_EDIT":
      return { ...state, editingId: action.payload.id, activeMenuId: null };

    case "CLOSE_EDIT":
      return { ...state, editingId: null };

    default:
      return state;
  }
}
```

### 4.3 Context и хук

```typescript
const ChatContext = createContext<{
  state: ChatState;
  dispatch: React.Dispatch<ChatAction>;
} | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, {
    messages: [],
    activeMenuId: null,
    editingId: null,
  });
  return (
    <ChatContext.Provider value={{ state, dispatch }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used inside ChatProvider");
  return ctx;
}
```

---

## 5. Компоненты

### 5.1 `<App />`

**Ответственность:** корневой layout, провайдер контекста, рендер `<EditModal>`.

```tsx
export default function App() {
  return (
    <ChatProvider>
      <div className={styles.root}>
        <PhoneScreen screenId="s1" />
        <PhoneScreen screenId="s2" />
      </div>
      <EditModal />
    </ChatProvider>
  );
}
```

**CSS `root`:**
```css
.root {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 48px;
  min-height: 100vh;
  background: var(--color-page-bg);
  padding: 32px 16px;
  box-sizing: border-box;
}
```

---

### 5.2 `<PhoneScreen screenId>`

**Props:**

| Prop | Тип | Описание |
|------|-----|----------|
| `screenId` | `ScreenId` | `"s1"` или `"s2"` |

**Структура JSX:**

```tsx
<div className={styles.phoneShell}>
  <div className={styles.screen}>
    <Header screenId={screenId} />
    <MessageList screenId={screenId} />
    <InputBar screenId={screenId} />
  </div>
</div>
```

**CSS ключевые правила:**

```css
.phoneShell {
  width: 360px;
  height: 720px;
  border-radius: 40px;
  border: 8px solid var(--color-phone-border);
  background: var(--color-phone-bg);
  box-shadow: 0 24px 64px rgba(0,0,0,0.35);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.screen {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
```

---

### 5.3 `<Header screenId>`

**Отображает:** аватарку и имя **собеседника** (peer), статус «в сети».

**Логика:**

```tsx
const config = SCREEN_CONFIG[screenId];
// config.peerName, config.peerInitials, config.peerColor
```

**Структура JSX:**

```tsx
<div className={styles.header}>
  <div className={styles.avatar} style={{ background: config.peerColor }}>
    {config.peerInitials}
  </div>
  <div className={styles.info}>
    <span className={styles.name}>{config.peerName}</span>
    <span className={styles.status}>в сети</span>
  </div>
</div>
```

**CSS:**

```css
.header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--color-header-bg);
  border-bottom: 1px solid var(--color-divider);
  flex-shrink: 0;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 14px;
  flex-shrink: 0;
}

.name { font-weight: 600; font-size: 15px; color: var(--color-text-primary); }
.status { font-size: 12px; color: var(--color-text-muted); }
```

---

### 5.4 `<MessageList screenId>`

**Ответственность:** рендер списка пузырей, автоскролл вниз.

**Автоскролл — реализация:**

```tsx
const bottomRef = useRef<HTMLDivElement>(null);
const { state } = useChatContext();

useEffect(() => {
  bottomRef.current?.scrollIntoView({ behavior: "smooth" });
}, [state.messages.length]);

return (
  <div className={styles.list}>
    {state.messages.map(msg => (
      <MessageBubble key={msg.id} message={msg} screenId={screenId} />
    ))}
    <div ref={bottomRef} />
  </div>
);
```

**CSS:**

```css
.list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  /* кастомный скроллбар */
  scrollbar-width: thin;
  scrollbar-color: var(--color-scrollbar) transparent;
}
```

---

### 5.5 `<MessageBubble message screenId>`

**Props:**

| Prop | Тип |
|------|-----|
| `message` | `Message` |
| `screenId` | `ScreenId` |

**Логика определения направления:**

```tsx
const isOwn = message.sender === screenId;
// isOwn = true  → сообщение справа, акцентный цвет
// isOwn = false → сообщение слева, нейтральный цвет
```

**Контекстное меню:**

- Состояние `activeMenuId` из контекста.
- `isMenuOpen = state.activeMenuId === message.id`
- Клик на пузырь → `dispatch({ type: "OPEN_MENU", payload: { id: message.id } })`

**Структура JSX:**

```tsx
<div className={`${styles.wrapper} ${isOwn ? styles.own : styles.peer}`}>
  <div
    className={`${styles.bubble} ${isOwn ? styles.bubbleOwn : styles.bubblePeer}`}
    onClick={handleBubbleClick}
  >
    <span className={styles.text}>{message.text}</span>
    <div className={styles.meta}>
      {message.edited && <span className={styles.edited}>изменено</span>}
      <span className={styles.time}>{formatTime(message.timestamp)}</span>
    </div>
  </div>

  {isMenuOpen && (
    <div className={`${styles.menu} ${isOwn ? styles.menuOwn : styles.menuPeer}`}>
      <button onClick={handleEditClick}>✏️ Редактировать</button>
      <button onClick={handleDeleteClick}>🗑 Удалить</button>
    </div>
  )}
</div>
```

**Вспомогательная функция:**

```typescript
function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
```

**CSS ключевые правила:**

```css
.wrapper { display: flex; flex-direction: column; max-width: 75%; }
.own    { align-self: flex-end; align-items: flex-end; }
.peer   { align-self: flex-start; align-items: flex-start; }

.bubble {
  padding: 8px 12px;
  border-radius: 18px;
  cursor: pointer;
  word-break: break-word;
  line-height: 1.4;
  font-size: 14px;
  transition: opacity 0.15s;
  user-select: none;
}
.bubble:active { opacity: 0.8; }

.bubbleOwn  { background: var(--color-bubble-own);  color: var(--color-bubble-own-text);  border-bottom-right-radius: 4px; }
.bubblePeer { background: var(--color-bubble-peer); color: var(--color-bubble-peer-text); border-bottom-left-radius: 4px; }

.meta { display: flex; gap: 4px; align-items: center; margin-top: 2px; }
.time   { font-size: 10px; color: var(--color-text-muted); }
.edited { font-size: 10px; color: var(--color-text-muted); font-style: italic; }

/* Контекстное меню */
.menu {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  background: var(--color-menu-bg);
  border-radius: 8px;
  padding: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  animation: fadeIn 0.12s ease;
}
.menu button {
  background: none;
  border: none;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  color: var(--color-text-primary);
  white-space: nowrap;
}
.menu button:hover { background: var(--color-menu-hover); }

.menuOwn  { flex-direction: row-reverse; }
.menuPeer { flex-direction: row; }

@keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
```

---

### 5.6 `<InputBar screenId>`

**Props:** `screenId: ScreenId`

**Состояние:** локальное `value: string` через `useState`.

**Логика отправки:**

```tsx
function handleSend() {
  const trimmed = value.trim();
  if (!trimmed) return;
  dispatch({ type: "SEND", payload: { text: trimmed, sender: screenId } });
  setValue("");
}

function handleKeyDown(e: React.KeyboardEvent) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
}
```

**Структура JSX:**

```tsx
<div className={styles.bar}>
  <input
    className={styles.input}
    type="text"
    placeholder="Написать сообщение…"
    value={value}
    onChange={e => setValue(e.target.value)}
    onKeyDown={handleKeyDown}
  />
  <button
    className={styles.sendBtn}
    onClick={handleSend}
    disabled={!value.trim()}
    aria-label="Отправить"
  >
    ➤
  </button>
</div>
```

**CSS:**

```css
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--color-inputbar-bg);
  border-top: 1px solid var(--color-divider);
  flex-shrink: 0;
}

.input {
  flex: 1;
  border: 1px solid var(--color-input-border);
  border-radius: 20px;
  padding: 8px 14px;
  font-size: 14px;
  background: var(--color-input-bg);
  color: var(--color-text-primary);
  outline: none;
}
.input:focus { border-color: var(--color-accent); }

.sendBtn {
  width: 36px; height: 36px;
  border-radius: 50%;
  background: var(--color-accent);
  color: #fff;
  border: none;
  cursor: pointer;
  font-size: 16px;
  display: flex; align-items: center; justify-content: center;
  transition: opacity 0.15s;
  flex-shrink: 0;
}
.sendBtn:disabled { opacity: 0.4; cursor: default; }
```

---

### 5.7 `<EditModal />`

**Ответственность:** модальное окно для редактирования текста сообщения. Рендерится через `ReactDOM.createPortal` в `document.body`.

**Состояние:**

```tsx
const { state, dispatch } = useChatContext();
const editingMessage = state.messages.find(m => m.id === state.editingId) ?? null;
const [draft, setDraft] = useState("");

// Синхронизировать draft с текстом сообщения при открытии
useEffect(() => {
  if (editingMessage) setDraft(editingMessage.text);
}, [editingMessage?.id]);
```

**Логика:**

```tsx
function handleSave() {
  if (!draft.trim() || !state.editingId) return;
  dispatch({ type: "EDIT", payload: { id: state.editingId, text: draft } });
}

function handleCancel() {
  dispatch({ type: "CLOSE_EDIT" });
}

// Закрытие по Escape
useEffect(() => {
  function onKey(e: KeyboardEvent) { if (e.key === "Escape") handleCancel(); }
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}, [state.editingId]);
```

**Рендер (только если `editingMessage !== null`):**

```tsx
if (!editingMessage) return null;

return ReactDOM.createPortal(
  <div className={styles.overlay} onClick={handleCancel}>
    <div className={styles.modal} onClick={e => e.stopPropagation()}>
      <h2 className={styles.title}>Редактировать сообщение</h2>
      <input
        className={styles.input}
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => e.key === "Enter" && handleSave()}
        autoFocus
      />
      <div className={styles.actions}>
        <button className={styles.btnCancel} onClick={handleCancel}>Отмена</button>
        <button
          className={styles.btnSave}
          onClick={handleSave}
          disabled={!draft.trim()}
        >
          Готово
        </button>
      </div>
    </div>
  </div>,
  document.body
);
```

**CSS:**

```css
.overlay {
  position: fixed;
  inset: 0;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: fadeIn 0.15s ease;
}

.modal {
  background: var(--color-modal-bg);
  border-radius: 16px;
  padding: 24px;
  width: 320px;
  box-shadow: 0 16px 48px rgba(0,0,0,0.3);
  display: flex;
  flex-direction: column;
  gap: 16px;
  animation: slideUp 0.18s ease;
}

.title { margin: 0; font-size: 16px; font-weight: 600; color: var(--color-text-primary); }

.input {
  width: 100%;
  border: 1px solid var(--color-input-border);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 14px;
  background: var(--color-input-bg);
  color: var(--color-text-primary);
  outline: none;
  box-sizing: border-box;
}
.input:focus { border-color: var(--color-accent); }

.actions { display: flex; gap: 8px; justify-content: flex-end; }

.btnCancel {
  padding: 8px 16px; border-radius: 8px; border: 1px solid var(--color-divider);
  background: transparent; color: var(--color-text-primary); cursor: pointer; font-size: 14px;
}
.btnSave {
  padding: 8px 16px; border-radius: 8px; border: none;
  background: var(--color-accent); color: #fff; cursor: pointer; font-size: 14px;
  font-weight: 600;
}
.btnSave:disabled { opacity: 0.4; cursor: default; }

@keyframes slideUp {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}
```

---

## 6. Логика и алгоритмы

### 6.1 Закрытие контекстного меню по клику вне пузыря

В `<App />` или `<MessageList />` вешается обработчик на `document`:

```tsx
useEffect(() => {
  function handleDocClick() {
    if (state.activeMenuId !== null) {
      dispatch({ type: "CLOSE_MENU" });
    }
  }
  document.addEventListener("click", handleDocClick);
  return () => document.removeEventListener("click", handleDocClick);
}, [state.activeMenuId]);
```

Клик на пузырь должен вызывать `e.stopPropagation()`, чтобы не закрывать меню сразу после открытия:

```tsx
function handleBubbleClick(e: React.MouseEvent) {
  e.stopPropagation();
  dispatch({ type: "OPEN_MENU", payload: { id: message.id } });
}
```

### 6.2 Генерация ID

```typescript
// src/utils/id.ts
export function generateId(): string {
  return crypto.randomUUID();
}
```

### 6.3 Формат времени

```typescript
export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
```

---

## 7. CSS и визуальные токены

### 7.1 Переменные (`src/index.css` — глобальные)

```css
:root {
  /* Страница */
  --color-page-bg: #1a1a2e;

  /* Корпус телефона */
  --color-phone-border: #2d2d44;
  --color-phone-bg: #16213e;

  /* Шапка и разделители */
  --color-header-bg: #0f3460;
  --color-divider: rgba(255,255,255,0.08);

  /* Пузыри */
  --color-bubble-own: #6C63FF;
  --color-bubble-own-text: #ffffff;
  --color-bubble-peer: #2a2a3e;
  --color-bubble-peer-text: #e0e0f0;

  /* Поле ввода */
  --color-inputbar-bg: #0f3460;
  --color-input-bg: #1a1a2e;
  --color-input-border: rgba(255,255,255,0.12);

  /* Акцент (кнопки, фокус) */
  --color-accent: #6C63FF;

  /* Текст */
  --color-text-primary: #e0e0f0;
  --color-text-muted: rgba(224,224,240,0.45);

  /* Контекстное меню */
  --color-menu-bg: #2a2a3e;
  --color-menu-hover: rgba(255,255,255,0.07);

  /* Скроллбар */
  --color-scrollbar: rgba(255,255,255,0.1);

  /* Модалка */
  --color-modal-bg: #1e1e32;
}
```

### 7.2 Сброс стилей

```css
*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}
```

---

## 8. Адаптивность

| Ширина viewport | Поведение |
|-----------------|-----------|
| ≥ 1024px | Два телефона рядом горизонтально, `gap: 48px` |
| 640px – 1023px | Два телефона рядом, `gap: 24px`, ширина телефона уменьшается до `calc(50vw - 32px)`, мин. 300px |
| < 640px | Вертикальный стек (`flex-direction: column`), телефон занимает `min(360px, 90vw)` |

**Media query:**

```css
@media (max-width: 1023px) {
  .root { gap: 24px; }
  .phoneShell { width: clamp(300px, calc(50vw - 32px), 360px); }
}

@media (max-width: 639px) {
  .root { flex-direction: column; align-items: center; gap: 32px; }
  .phoneShell { width: min(360px, 90vw); height: 600px; }
}
```

---

## 9. Обработка крайних случаев

| Сценарий | Обработка |
|----------|-----------|
| Пользователь нажимает Enter в пустом поле | Отправка не происходит (`if (!trimmed) return`) |
| Пользователь сохраняет пустой текст в модалке | Кнопка «Готово» `disabled`; `handleSave` проверяет `draft.trim()` |
| Пользователь нажимает «Редактировать» → закрывает браузер → открывает снова | Данные теряются (нет персистентности — by design) |
| Редактирование уже удалённого сообщения | Невозможно: удаление через dispatch происходит из UI, модалка читает `messages.find(id)` — вернёт `undefined`, компонент вернёт `null` |
| Одновременно открыто меню и модалка | Невозможно: `OPEN_EDIT` сбрасывает `activeMenuId: null` |
| Клик на кнопку меню всплывает до overlay | `e.stopPropagation()` на кнопках меню; клик по overlay закрывает меню через глобальный обработчик |
| Нажатие `Escape` при открытой модалке | `CLOSE_EDIT` dispatch в `useEffect` на keydown |
| Очень длинное слово без пробелов в сообщении | `word-break: break-word` на `.bubble` |
| Много сообщений — скролл | `overflow-y: auto` на `.list`; `scrollIntoView` при добавлении |

---

## 10. Тест-кейсы

### TC-01: Отправка сообщения

**Шаги:**
1. Ввести «Привет» в InputBar Экрана 1.
2. Нажать Enter.

**Ожидаемо:**
- В Экране 1 появляется пузырь справа с текстом «Привет».
- В Экране 2 появляется пузырь слева с текстом «Привет».
- Поле ввода Экрана 1 очищено.

---

### TC-02: Отправка пустого сообщения

**Шаги:**
1. Не вводить текст в InputBar Экрана 2.
2. Нажать кнопку «Отправить».

**Ожидаемо:** никаких новых сообщений; поле остаётся пустым.

---

### TC-03: Контекстное меню

**Шаги:**
1. Отправить сообщение с Экрана 1.
2. Нажать на пузырь в Экране 1.

**Ожидаемо:** под пузырём появляются кнопки «✏️ Редактировать» и «🗑 Удалить».

**Шаги (продолжение):**
3. Нажать на тот же пузырь снова.

**Ожидаемо:** меню скрывается.

---

### TC-04: Закрытие меню кликом вне

**Шаги:**
1. Открыть меню (см. TC-03).
2. Кликнуть в пустую область MessageList.

**Ожидаемо:** меню закрывается.

---

### TC-05: Одно меню одновременно

**Шаги:**
1. Отправить два сообщения.
2. Открыть меню первого.
3. Нажать на второй пузырь.

**Ожидаемо:** меню первого закрывается, открывается меню второго.

---

### TC-06: Удаление сообщения

**Шаги:**
1. Отправить «Тест» с Экрана 2.
2. Нажать на пузырь в Экране 2 → «🗑 Удалить».

**Ожидаемо:**
- Пузырь исчезает из Экрана 2.
- Пузырь исчезает из Экрана 1.
- Меню закрыто.

---

### TC-07: Открытие модалки редактирования

**Шаги:**
1. Отправить «Старый текст» с Экрана 1.
2. Нажать на пузырь → «✏️ Редактировать».

**Ожидаемо:**
- Модальное окно появляется по центру.
- Фон за ним размыт.
- Поле ввода содержит «Старый текст» и сфокусировано.

---

### TC-08: Сохранение редактирования

**Шаги:**
1. (Продолжение TC-07) Очистить поле, ввести «Новый текст».
2. Нажать «Готово».

**Ожидаемо:**
- Модалка закрывается.
- В Экране 1 пузырь показывает «Новый текст» + «изменено».
- В Экране 2 тот же пузырь показывает «Новый текст» + «изменено».

---

### TC-09: Отмена редактирования

**Шаги:**
1. Открыть модалку (TC-07). Изменить текст на «Черновик».
2. Нажать «Отмена».

**Ожидаемо:** модалка закрывается, текст сообщения не изменён.

---

### TC-10: Закрытие модалки кликом по блюру

**Шаги:**
1. Открыть модалку. Изменить текст.
2. Кликнуть по затемнённому фону вне модалки.

**Ожидаемо:** модалка закрывается без изменений (аналогично TC-09).

---

### TC-11: Закрытие модалки клавишей Escape

**Шаги:**
1. Открыть модалку.
2. Нажать `Escape`.

**Ожидаемо:** модалка закрывается без изменений.

---

### TC-12: Кнопка «Готово» заблокирована при пустом поле

**Шаги:**
1. Открыть модалку. Очистить поле ввода.

**Ожидаемо:** кнопка «Готово» недоступна (`disabled`), сохранение невозможно.

---

### TC-13: Автоскролл

**Шаги:**
1. Отправить 20+ сообщений подряд.

**Ожидаемо:** оба экрана прокручены вниз, последнее сообщение видно.

---

### TC-14: Шапки экранов

**Ожидаемо без действий:**
- Шапка Экрана 1 показывает: аватарка «У» + «ученик».
- Шапка Экрана 2 показывает: аватарка «ИР» + «Император Руслан».

---

### TC-15: Отметка «изменено»

**Шаги:**
1. Отправить сообщение, отредактировать его (TC-08).

**Ожидаемо:** на пузыре есть мелкий текст «изменено» в обоих экранах. При повторном редактировании отметка остаётся.
