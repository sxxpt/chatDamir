import { SCREEN_CONFIG } from "../../context/ChatContext";
import type { ScreenId } from "../../types";
import styles from "./Header.module.css";

interface HeaderProps {
  screenId: ScreenId;
}

export function Header({ screenId }: HeaderProps) {
  const config = SCREEN_CONFIG[screenId];
  return (
    <div className={styles.header}>
      <div className={styles.avatar} style={{ background: config.peerColor }}>
        {config.peerInitials}
      </div>
      <div className={styles.info}>
        <span className={styles.name}>{config.peerName}</span>
        <span className={styles.status}>в сети</span>
      </div>
    </div>
  );
}
