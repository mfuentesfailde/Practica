
import p5 from "p5";
import { CapacitorFlash } from "@capgo/capacitor-flash";
import { textToMorse } from "./sketch.js";
import "./style.css";

const message = document.querySelector("#message");
const result = document.querySelector("#result");
const status = document.querySelector("#status");

let transmitting = false;
let stopRequested = false;
let lightOn = false;

const UNIT = 180; // Duración del punto en ms

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

document.querySelector("#translate").onclick = () => {
  result.textContent = textToMorse(message.value);
};

async function setLight(on) {
  if (on) {
    await CapacitorFlash.switchOn();
  } else {
    await CapacitorFlash.switchOff();
  }
  lightOn = on;
}

async function transmitMorse() {
  if (transmitting) return;

  if (!message.value.trim()) {
    status.textContent = "Escribe un mensaje primero";
    return;
  }

  const available = await CapacitorFlash.isAvailable();

  if (!available.value) {
    status.textContent = "Linterna no disponible";
    return;
  }

  const morse = textToMorse(message.value);

  if (!morse) return;

  transmitting = true;
  stopRequested = false;

  result.textContent = morse;
  status.textContent = "Transmitiendo...";

  try {
    const words = morse.split(" / ");

    for (let w = 0; w < words.length; w++) {
      const letters = words[w].split(" ");

      for (let l = 0; l < letters.length; l++) {
        const symbols = letters[l].split("");

        for (let s = 0; s < symbols.length; s++) {
          if (stopRequested) break;

          const duration =
            symbols[s] === "." ? UNIT : UNIT * 3;

          await setLight(true);
          await sleep(duration);
          await setLight(false);

          // Separación entre puntos y rayas
          if (s < symbols.length - 1) {
            await sleep(UNIT);
          }
        }

        if (stopRequested) break;

        // Separación entre letras
        if (l < letters.length - 1) {
          await sleep(UNIT * 3);
        }
      }

      if (stopRequested) break;

      // Separación entre palabras
      if (w < words.length - 1) {
        await sleep(UNIT * 7);
      }
    }

    status.textContent = stopRequested
      ? "Transmisión detenida"
      : "Transmisión finalizada";

  } catch (error) {
    console.error(error);
    status.textContent = "Error al controlar la linterna";
  } finally {
    try {
      await setLight(false);
    } catch (error) {
      console.error("No se pudo apagar la linterna", error);
    }

    transmitting = false;
    lightOn = false;
  }
}

document.querySelector("#send").onclick = transmitMorse;

document.querySelector("#stop").onclick = async () => {
  stopRequested = true;

  try {
    await setLight(false);
  } catch (error) {
    console.error(error);
  }
};

// Visualizador con p5.js
new p5((p) => {
  p.setup = () => {
    const canvas = p.createCanvas(300, 100);
    canvas.parent("visualizer");
  };

  p.draw = () => {
    p.background(3, 32, 99);

    p.noStroke();
    p.fill(lightOn ? "#00ff88" : "#555f75");

    p.circle(150, 50, lightOn ? 55 : 30);

    p.fill(255);
    p.textAlign(p.CENTER);
    p.text(lightOn ? "LUZ" : "ESPERANDO", 150, 90);
  };
});
