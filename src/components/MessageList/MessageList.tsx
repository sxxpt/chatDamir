import { useEffect, useRef } from "react";
import { useChatContext } from "../../context/ChatContext";
import type { ScreenId } from "../../types";
import { MessageBubble } from "../MessageBubble/MessageBubble";
import styles from "./MessageList.module.css";

interface MessageListProps {
  screenId: ScreenId;
}

export function MessageList({ screenId }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const { state } = useChatContext();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.messages.length]);

  return (
    <div className={styles.list}>
      {state.messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} screenId={screenId} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
