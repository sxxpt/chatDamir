import { Header } from "../Header/Header";
import { MessageList } from "../MessageList/MessageList";
import { InputBar } from "../InputBar/InputBar";
import type { ScreenId } from "../../types";
import styles from "./PhoneScreen.module.css";

interface PhoneScreenProps {
  screenId: ScreenId;
}

export function PhoneScreen({ screenId }: PhoneScreenProps) {
  return (
    <div className={styles.phoneShell}>
      <div className={styles.screen}>
        <Header screenId={screenId} />
        <MessageList screenId={screenId} />
        <InputBar screenId={screenId} />
      </div>
    </div>
  );
}
