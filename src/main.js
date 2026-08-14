// Entry point: load the copy from dialogos.yaml, validate it, start the scene.

import { parseYaml } from './yaml.js';
import { createScene } from './scene.js';

const CONFIG_URL = 'dialogos.yaml';

const DEFAULTS = {
  title: 'ME VOY DE VACACIONES',
  subtitle: '',
  textSpeed: 45,
  bubbleHold: 1.3,
  endingSign: 'VACACIONES',
  endingHold: 5,
  footer: '',
};

boot();

async function boot() {
  const elements = {
    title: document.getElementById('title'),
    subtitle: document.getElementById('subtitle'),
    footer: document.getElementById('footer'),
    canvas: document.getElementById('scene'),
    overlay: document.getElementById('overlay'),
    bubbleNpc: document.getElementById('bubble-npc'),
    bubbleHero: document.getElementById('bubble-hero'),
    signLabel: document.getElementById('sign-label'),
    finale: document.getElementById('finale'),
    error: document.getElementById('error'),
  };

  let config;
  try {
    config = normalize(await loadConfig());
  } catch (error) {
    showError(elements, error);
    return;
  }

  document.title = config.title;
  elements.title.textContent = config.title;
  elements.subtitle.textContent = config.subtitle;
  elements.footer.textContent = config.footer;
  elements.signLabel.textContent = config.ending.sign;

  createScene({
    canvas: elements.canvas,
    overlay: elements.overlay,
    elements,
    config,
  }).start();
}

async function loadConfig() {
  let response;
  try {
    response = await fetch(CONFIG_URL, { cache: 'no-store' });
  } catch (error) {
    throw new Error(
      `No se ha podido leer ${CONFIG_URL} (${error.message}). ` +
        'Recuerda que la página necesita servirse por HTTP: usa ./run.sh o el contenedor Docker.',
    );
  }

  if (!response.ok) {
    throw new Error(`No se ha podido leer ${CONFIG_URL}: HTTP ${response.status}.`);
  }

  return parseYaml(await response.text());
}

function normalize(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('dialogos.yaml está vacío o no es un mapa de claves.');
  }

  const encounters = Array.isArray(raw.encounters) ? raw.encounters : [];
  if (encounters.length === 0) {
    throw new Error('dialogos.yaml necesita al menos un elemento en "encounters".');
  }

  // "npc" is optional: leaving it empty gives a bubble with no name label.
  encounters.forEach((encounter, index) => {
    for (const field of ['question', 'answer']) {
      if (typeof encounter?.[field] !== 'string' || encounter[field].trim() === '') {
        throw new Error(`El encuentro nº ${index + 1} no tiene "${field}".`);
      }
    }
  });

  const hero = raw.hero || {};
  const ending = raw.ending || {};

  return {
    title: text(raw.title, DEFAULTS.title),
    subtitle: text(raw.subtitle, DEFAULTS.subtitle),
    footer: text(raw.footer, DEFAULTS.footer),
    hero: {
      name: optionalName(hero.name),
      textSpeed: number(hero.text_speed, DEFAULTS.textSpeed),
      bubbleHold: number(hero.bubble_hold, DEFAULTS.bubbleHold),
    },
    encounters: encounters.map((encounter) => ({
      npc: optionalName(encounter.npc),
      style: text(encounter.style, 'plain'),
      question: encounter.question,
      answer: encounter.answer,
    })),
    ending: {
      sign: text(ending.sign, DEFAULTS.endingSign),
      message: text(ending.message, ''),
      hold: number(ending.hold, DEFAULTS.endingHold),
    },
  };
}

function text(value, fallback) {
  return typeof value === 'string' && value !== '' ? value : fallback;
}

// Names are optional. Absent, null and "" all mean the same thing: a bubble
// with no label. There is no stand-in name.
function optionalName(value) {
  return typeof value === 'string' ? value : '';
}

function number(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback;
}

function showError(elements, error) {
  elements.error.hidden = false;
  elements.error.textContent = error.message;
  elements.canvas.hidden = true;
  console.error(error);
}
