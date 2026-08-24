import "./style.css";
import { createBackground } from "./three/scene.js";
import { initProgress, initReveal, initYear } from "./ui.js";

createBackground(document.getElementById("bg"));

initReveal();
initProgress();
initYear();
