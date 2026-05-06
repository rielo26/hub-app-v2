import React from "react";
import ReactDOM from "react-dom/client";

import { App } from "./App";
import "@codegouvfr/react-dsfr/dsfr/dsfr.min.css";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
