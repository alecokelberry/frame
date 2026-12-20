import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import { watchTheme } from "../theme/theme";
import { StyleGuide } from "./style-guide";

const root = document.getElementById("root");
if (!root) {
	throw new Error("design.html is missing #root");
}

watchTheme();

createRoot(root).render(
	<StrictMode>
		<StyleGuide />
	</StrictMode>,
);
