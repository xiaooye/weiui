import { Slider } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [volume, setVolume] = useState(30);
  return (
    <div>
      <Slider label="Volume" value={volume} onChange={setVolume} />
      <p>Volume: {volume}</p>
    </div>
  );
}
