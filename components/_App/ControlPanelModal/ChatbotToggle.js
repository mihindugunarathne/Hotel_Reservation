import React, { useEffect, useState } from "react";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import styles from "@/components/_App/ControlPanelModal/DarkAndLightMode.module.css";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";

export const AI_ASSISTANT_VISIBLE_KEY = "aiAssistantVisible";
export const AI_ASSISTANT_VISIBILITY_EVENT = "aiAssistantVisibilityChanged";

const ChatbotToggle = () => {
  const { data: isAiAssistantEnabled } = IsAppSettingEnabled("IsAiAssistantEnabled");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(localStorage.getItem(AI_ASSISTANT_VISIBLE_KEY) === "true");
  }, []);

  const handleChange = (event) => {
    const next = event.target.checked;
    setVisible(next);
    localStorage.setItem(AI_ASSISTANT_VISIBLE_KEY, next ? "true" : "false");
    window.dispatchEvent(new Event(AI_ASSISTANT_VISIBILITY_EVENT));
  };

  if (isAiAssistantEnabled !== true) return null;

  return (
    <div className={styles.darkModeBox}>
      <h3>AI Assistant</h3>
      <FormControlLabel
        control={<Switch checked={visible} onChange={handleChange} />}
        label={visible ? "Chatbot visible" : "Chatbot hidden"}
      />
    </div>
  );
};

export default ChatbotToggle;
