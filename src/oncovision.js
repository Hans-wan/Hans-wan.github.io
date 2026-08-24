import "./style.css";
import { createRockField } from "./oncovision-scene.js";
import { initProgress, initReveal, initYear } from "./ui.js";

createRockField(document.getElementById("bg"));
initReveal();
initProgress();
initYear();
