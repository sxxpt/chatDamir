/** Идентификатор экрана-отправителя */
export type ScreenId = "s1" | "s2";

/** Вложение к сообщению */
export interface MessageAttachment {
  name: string;
  type: string;
  url: string; // Base64 Data URL
}

/** Одно сообщение в чате */
export interface Message {
  id: string;          // crypto.randomUUID()
  text: string;        // текст (может быть пустым, если есть вложение)
  sender: ScreenId;    // кто отправил
  timestamp: number;   // Date.now() в момент отправки
  edited: boolean;     // true, если текст/подпись менялась хотя бы раз
  attachment?: MessageAttachment; // необязательное вложение
}

/** Глобальное состояние */
export interface ChatState {
  messages: Message[];
  /** Информация об открытом меню; null = нет */
  activeMenu: { messageId: string; screenId: ScreenId } | null;
  /** id сообщения, которое редактируется; null = модалка закрыта */
  editingId: string | null;
}
