// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the starfield. ?shot=cover|play|scan|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_LOW_FUEL, EVENT_OVER, EVENT_REFUEL, EVENT_RETURN_HOME,
  EVENT_SCAN_DONE, EVENT_SCAN_START, EVENT_WIN, noteLaunch, resetWorld,
  resultsTable, stepWorld,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SCAN, consumeClick,
  consumePress, createInput, inside, thrustVector,
} from './input.js';
import { createRenderer, draw, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  createAudio, playClick, playDiscovery, playLowFuel, playScanStart, playWin,
  toggleMute, unlockAudio,
} from './audio.js';
import { setAutopilot } from './ship.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

let screen = SCREEN_TITLE;
let results = null;

/** A handle for automated play-tests: the live world and screen. */
window.__nova = {
  world,
  get screen() { return screen; },
  get results() { return results; },
};

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  if (screen === SCREEN_OVER) results = resultsTable(world);
  let painted = 0;
  function paint() {
    draw(renderer, world, screen, results, audio.muted);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  // Keyboard works from the moment the page opens: the canvas takes focus
  // on load instead of waiting for a first click.
  canvas.focus();
  let accumulator = 0;
  let last = performance.now();
  let buttons = null;
  /** A scan request waits here until a simulation step takes it: at
   *  120/144 Hz most frames run zero fixed steps, and a press consumed by
   *  such a frame used to vanish before any step saw it. */
  let scanQueued = false;

  // Screen readers (and anyone watching the page's text) hear the changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world);
    noteLaunch(world);
    results = null;
    accumulator = 0;
    scanQueued = false;
    screen = SCREEN_PLAY;
    canvas.focus();
    announce('Playing. Survey all six worlds, then fly home to Meridian Station.');
  }

  function endGame(won) {
    results = resultsTable(world);
    screen = SCREEN_OVER;
    if (won) playWin(audio);
    announce(won
      ? `Survey complete. Score ${world.score}.`
      : `Time up. ${world.scannedCount} of 6 worlds surveyed. Score ${world.score}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_SCAN_START) playScanStart(audio);
    if (events & EVENT_SCAN_DONE) playDiscovery(audio);
    if (events & EVENT_LOW_FUEL) playLowFuel(audio);
    if (events & EVENT_REFUEL) playClick(audio);
    if (events & EVENT_RETURN_HOME) {
      playClick(audio);
      announce('Survey complete — return to Meridian Station to bring the findings home.');
    }
    if (events & EVENT_OVER) endGame(Boolean(events & EVENT_WIN));
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;

    const click = consumeClick(input);
    if (click !== null) {
      unlockAudio(audio);
      if (buttons !== null && inside(click, buttons.scan)) {
        if (screen === SCREEN_PLAY) scanQueued = true;
        playClick(audio);
      } else if (buttons !== null && inside(click, buttons.mute)) {
        toggleMute(audio);
        playClick(audio);
      } else if (buttons !== null && inside(click, buttons.pause)) {
        if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
        playClick(audio);
      } else if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
      } else if (screen === SCREEN_PLAY && click.x < 980) {
        setAutopilot(world.ship, { x: click.x, y: click.y });
      }
    }
    if (consumePress(input, ACTION_CONFIRM)) {
      unlockAudio(audio);
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (consumePress(input, ACTION_PAUSE)) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (consumePress(input, ACTION_MUTE)) toggleMute(audio);

    if (screen === SCREEN_PLAY) {
      // A held thrust key takes the ship back from the autopilot at once.
      const thrust = thrustVector(input);
      if (thrust !== null) setAutopilot(world.ship, null);
      if (consumePress(input, ACTION_SCAN)) scanQueued = true;
      accumulator += elapsed;
      let steps = 0;
      let scanSent = false;
      while (accumulator >= STEP && steps < 8) {
        // The queued scan goes to the first step of this frame, and only
        // then is the queue cleared — a frame with no step keeps it.
        const sendScan = scanQueued && !scanSent;
        const events = stepWorld(world, thrust, sendScan);
        if (sendScan) {
          scanQueued = false;
          scanSent = true;
        }
        handleEvents(events);
        accumulator -= STEP;
        steps += 1;
        if (screen !== SCREEN_PLAY) break;
      }
      if (steps === 8) accumulator = 0;
    }

    buttons = draw(renderer, world, screen, results, audio.muted).buttons;
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
