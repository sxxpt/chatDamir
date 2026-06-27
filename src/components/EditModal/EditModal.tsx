import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useChatContext } from "../../context/ChatContext";
import styles from "./EditModal.module.css";

export function EditModal() {
  const { state, dispatch } = useChatContext();
  const editingMessage =
    state.messages.find((m) => m.id === state.editingId) ?? null;
  const [draft, setDraft] = useState("");

  // Sync draft with message text when it is opened
  useEffect(() => {
    if (editingMessage) {
      setDraft(editingMessage.text);
    }
  }, [editingMessage?.id]);

  const handleSave = () => {
    if (!state.editingId || (!draft.trim() && !editingMessage?.attachment)) return;
    dispatch({ type: "EDIT", payload: { id: state.editingId, text: draft } });
  };

  const handleCancel = () => {
    dispatch({ type: "CLOSE_EDIT" });
  };

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleCancel();
      }
    };
    if (state.editingId) {
      window.addEventListener("keydown", onKey);
    }
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [state.editingId]);

  if (!editingMessage) return null;

  const hasAttachment = !!editingMessage.attachment;

  return createPortal(
    <div className={styles.overlay} onClick={handleCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>
          {hasAttachment ? "Редактировать подпись" : "Редактировать сообщение"}
        </h2>
        <input
          className={styles.input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSave()}
          placeholder={hasAttachment ? "Добавить подпись…" : "Введите сообщение…"}
          autoFocus
        />
        <div className={styles.actions}>
          <button className={styles.btnCancel} onClick={handleCancel}>
            Отмена
          </button>
          <button
            className={styles.btnSave}
            onClick={handleSave}
            disabled={!draft.trim() && !hasAttachment}
          >
            Готово
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
