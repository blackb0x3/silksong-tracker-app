import { startSplash } from "./lib/startupSplash";

const root = document.getElementById("root");
const splash = document.getElementById("startup-splash");
if (!root || !splash) throw new Error("Application startup elements are missing");
startSplash({ root, splash, load: () => import("./application") });
