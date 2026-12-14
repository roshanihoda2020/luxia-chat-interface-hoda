
  // Must load first: selects the demo dataset and its storage namespace before any module reads storage.
  import "./app/features/demo/presentationDataset";
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";

  createRoot(document.getElementById("root")!).render(<App />);
