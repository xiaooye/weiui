import { Rating } from "@weiui/react";
import { useState } from "react";

export default function App() {
  const [score, setScore] = useState(3);
  return (
    <div>
      <Rating aria-label="Your rating" value={score} onValueChange={setScore} />
      <p>Score: {score}</p>
    </div>
  );
}
