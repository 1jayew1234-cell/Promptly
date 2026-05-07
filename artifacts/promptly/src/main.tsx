import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const storedTheme = localStorage.getItem("promptly-theme");
document.documentElement.classList.add(storedTheme === "light" ? "light" : "dark");

createRoot(document.getElementById("root")!).render(<App />);
