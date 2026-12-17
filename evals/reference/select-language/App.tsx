import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [lang, setLang] = useState("en");
  return (
    <div>
      <Select value={lang} onValueChange={setLang}>
        <SelectTrigger aria-label="Language">
          <SelectValue placeholder="Pick a language" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="en">English</SelectItem>
          <SelectItem value="fr">French</SelectItem>
          <SelectItem value="de">German</SelectItem>
        </SelectContent>
      </Select>
      <p>Chosen: {lang}</p>
    </div>
  );
}
