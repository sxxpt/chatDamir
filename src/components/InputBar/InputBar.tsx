import React, { useState, useRef } from "react";
import { useChatContext } from "../../context/ChatContext";
import type { ScreenId, MessageAttachment } from "../../types";
import styles from "./InputBar.module.css";

interface InputBarProps {
  screenId: ScreenId;
}

export function InputBar({ screenId }: InputBarProps) {
  const [value, setValue] = useState("");
  const [attachment, setAttachment] = useState<MessageAttachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { dispatch } = useChatContext();

  const handlePaperclipClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setAttachment({
          name: file.name,
          type: file.type,
          url: event.target.result as string,
        });
      }
    };
    reader.readAsDataURL(file);
    // Reset file input value to allow selecting the same file again
    e.target.value = "";
  };

  const handleClearAttachment = () => {
    setAttachment(null);
  };

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed && !attachment) return;

    dispatch({
      type: "SEND",
      payload: {
        text: trimmed,
        sender: screenId,
        attachment: attachment || undefined,
      },
    });

    setValue("");
    setAttachment(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isImage = attachment?.type.startsWith("image/");
  const isVideo = attachment?.type.startsWith("video/");

  return (
    <div className={styles.container}>
      {attachment && (
        <div className={styles.previewContainer}>
          <div className={styles.previewWrapper}>
            {isImage ? (
              <img
                src={attachment.url}
                alt="preview"
                className={styles.imagePreview}
              />
            ) : isVideo ? (
              <div className={styles.videoPreviewPlaceholder}>
                <span className={styles.videoIcon}>🎥</span>
              </div>
            ) : (
              <div className={styles.filePreviewPlaceholder}>
                <span className={styles.fileIcon}>📄</span>
              </div>
            )}
            <div className={styles.fileDetails}>
              <span className={styles.fileName}>{attachment.name}</span>
              <span className={styles.fileSize}>Готов к отправке</span>
            </div>
            <button
              className={styles.clearBtn}
              onClick={handleClearAttachment}
              aria-label="Удалить файл"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      <div className={styles.bar}>
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
        <button
          className={styles.clipBtn}
          onClick={handlePaperclipClick}
          type="button"
          aria-label="Прикрепить файл"
        >
          📎
        </button>
        <input
          className={styles.input}
          type="text"
          placeholder={attachment ? "Добавить подпись…" : "Написать сообщение…"}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className={styles.sendBtn}
          onClick={handleSend}
          disabled={!value.trim() && !attachment}
          aria-label="Отправить"
        >
          ➤
        </button>
      </div>
    </div>
  );
}
