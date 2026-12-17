import { Switch } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [dark, setDark] = useState(false);
  return (
    <Switch
      label="Dark mode"
      checked={dark}
      onChange={(event) => {
        setDark(event.target.checked);
        document.documentElement.classList.toggle("dark", event.target.checked);
      }}
    />
  );
}
