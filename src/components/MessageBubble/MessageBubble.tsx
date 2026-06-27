import React from "react";
import { useChatContext } from "../../context/ChatContext";
import type { Message, ScreenId } from "../../types";
import styles from "./MessageBubble.module.css";

interface MessageBubbleProps {
  message: Message;
  screenId: ScreenId;
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessageBubble({ message, screenId }: MessageBubbleProps) {
  const { state, dispatch } = useChatContext();
  const isOwn = message.sender === screenId;
  const isMenuOpen =
    state.activeMenu?.messageId === message.id &&
    state.activeMenu?.screenId === screenId;

  const handleBubbleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: "OPEN_MENU", payload: { id: message.id, screenId } });
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: "OPEN_EDIT", payload: { id: message.id } });
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch({ type: "DELETE", payload: { id: message.id } });
  };

  const isImage = message.attachment?.type.startsWith("image/");
  const isVideo = message.attachment?.type.startsWith("video/");

  return (
    <div className={`${styles.wrapper} ${isOwn ? styles.own : styles.peer}`}>
      <div
        className={`${styles.bubble} ${
          isOwn ? styles.bubbleOwn : styles.bubblePeer
        } ${message.attachment ? styles.bubbleWithAttachment : ""} ${
          message.attachment && !message.text ? styles.bubbleAttachmentOnly : ""
        }`}
        onClick={handleBubbleClick}
      >
        {message.attachment && (
          <div className={styles.attachmentWrapper}>
            {isImage ? (
              <img
                src={message.attachment.url}
                alt={message.attachment.name}
                className={styles.imageAttachment}
              />
            ) : isVideo ? (
              <video
                src={message.attachment.url}
                controls
                className={styles.videoAttachment}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <a
                href={message.attachment.url}
                download={message.attachment.name}
                className={styles.fileAttachment}
                onClick={(e) => e.stopPropagation()}
              >
                <span className={styles.fileIconInline}>📄</span>
                <span className={styles.fileAttachmentName}>
                  {message.attachment.name}
                </span>
              </a>
            )}
          </div>
        )}

        {message.text && <span className={styles.text}>{message.text}</span>}

        <div className={`${styles.meta} ${message.attachment && !message.text ? styles.metaOverlay : ""}`}>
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
  );
}
