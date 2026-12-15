// Development-only tile catalog (tile-catalog.html). Not part of the app build: vite builds index.html only.
import { createRoot } from "react-dom/client";
import "../../styles/index.css";
import { TileCatalog } from "./TileCatalog";

createRoot(document.getElementById("root")!).render(<TileCatalog />);
