import { useEffect, useState } from "react";
import { ChatProvider, useChatContext } from "./context/ChatContext";
import { PhoneScreen } from "./components/PhoneScreen/PhoneScreen";
import { EditModal } from "./components/EditModal/EditModal";
import styles from "./App.module.css";

function ChatLayout() {
  const { state, dispatch } = useChatContext();

  useEffect(() => {
    function handleDocClick() {
      if (state.activeMenu !== null) {
        dispatch({ type: "CLOSE_MENU" });
      }
    }
    document.addEventListener("click", handleDocClick);
    return () => document.removeEventListener("click", handleDocClick);
  }, [state.activeMenu, dispatch]);

  return (
    <div className={styles.root}>
      <PhoneScreen screenId="s1" />
      <PhoneScreen screenId="s2" />
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <ChatProvider>
      <ChatLayout />
      <EditModal />
      <button
        className={styles.themeToggle}
        onClick={toggleTheme}
        aria-label="Переключить тему"
      >
        {theme === "dark" ? "☀️" : "🌙"}
      </button>
    </ChatProvider>
  );
}
