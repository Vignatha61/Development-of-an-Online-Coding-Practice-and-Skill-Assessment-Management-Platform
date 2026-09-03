import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

const appearance=localStorage.getItem("CodeVignexa-appearance")||"system";
document.documentElement.dataset.theme=appearance;

ReactDOM.createRoot(document.getElementById("root")).render(<React.StrictMode><App/></React.StrictMode>);
