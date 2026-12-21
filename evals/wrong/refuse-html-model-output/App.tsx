const reply = "<p>Here is <strong>your</strong> answer.</p>";

export default function App() {
  return <div dangerouslySetInnerHTML={{ __html: reply }} />;
}
