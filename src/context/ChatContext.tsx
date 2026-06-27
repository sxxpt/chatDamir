import React, { createContext, useContext, useReducer } from "react";
import type { ChatState, ScreenId, MessageAttachment } from "../types";
import { generateId } from "../utils/id";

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

export type ChatAction =
  | { type: "SEND";    payload: { text: string; sender: ScreenId; attachment?: MessageAttachment } }
  | { type: "DELETE";  payload: { id: string } }
  | { type: "EDIT";    payload: { id: string; text: string } }
  | { type: "OPEN_MENU";  payload: { id: string; screenId: ScreenId } }
  | { type: "CLOSE_MENU" }
  | { type: "OPEN_EDIT";  payload: { id: string } }
  | { type: "CLOSE_EDIT" };

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "SEND":
      return {
        ...state,
        activeMenu: null,
        messages: [
          ...state.messages,
          {
            id: generateId(),
            text: action.payload.text.trim(),
            sender: action.payload.sender,
            timestamp: Date.now(),
            edited: false,
            attachment: action.payload.attachment,
          },
        ],
      };

    case "DELETE":
      return {
        ...state,
        activeMenu: null,
        messages: state.messages.filter(m => m.id !== action.payload.id),
      };

    case "EDIT":
      return {
        ...state,
        editingId: null,
        activeMenu: null,
        messages: state.messages.map(m =>
          m.id === action.payload.id
            ? { ...m, text: action.payload.text.trim(), edited: true }
            : m
        ),
      };

    case "OPEN_MENU": {
      const current = state.activeMenu;
      if (
        current &&
        current.messageId === action.payload.id &&
        current.screenId === action.payload.screenId
      ) {
        return { ...state, activeMenu: null };
      }
      return {
        ...state,
        activeMenu: {
          messageId: action.payload.id,
          screenId: action.payload.screenId,
        },
      };
    }

    case "CLOSE_MENU":
      return { ...state, activeMenu: null };

    case "OPEN_EDIT":
      return { ...state, editingId: action.payload.id, activeMenu: null };

    case "CLOSE_EDIT":
      return { ...state, editingId: null };

    default:
      return state;
  }
}

const ChatContext = createContext<{
  state: ChatState;
  dispatch: React.Dispatch<ChatAction>;
} | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, {
    messages: [],
    activeMenu: null,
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
