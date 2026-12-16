// Mascot reaction logic (pure: no DOM, no three.js). Maps app events to animation steps.

/** Clip names as exported in assets/quiz-elephant-mascot.glb. */
export const CLIP = {
  idle: 'ElephantALL_Idle1',
  idle2: 'ElephantALL_idle2',
  idle3: 'ElephantALL_Idle3',
  walk: 'ElephantALL_walk',
  run: 'ElephantALL_Run',
  cheer: 'ElephantALL_Firing',
  passout: 'ElephantALL_Passout',
  downIn: 'ElephantALL_DownIn',
  downOut: 'ElephantALL_DownOut',
};

const STREAK_RUN_EVERY = 5;
const SUBMIT_CHEER_RATIO = 0.8;
const SUBMIT_OK_RATIO = 0.5;

/** Play each step once in order, then loop `loop`. */
function reaction(steps, loop = CLIP.idle) {
  return { steps, loop };
}

function isEvent(event) {
  return typeof event === 'object' && event !== null && typeof event.type === 'string';
}

function isRatio(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

/**
 * One mascot instance. The streak of consecutive correct practice answers lives here,
 * so callers only forward events and never track state themselves.
 */
export function createMascotReactions() {
  let streak = 0;

  function answered(event) {
    if (typeof event.correct !== 'boolean') return null;
    if (!event.correct) {
      streak = 0;
      return reaction([CLIP.downIn, CLIP.downOut]);
    }
    streak += 1;
    return reaction([streak % STREAK_RUN_EVERY === 0 ? CLIP.run : CLIP.walk]);
  }

  function submitted(event) {
    if (!isRatio(event.ratio)) return null;
    if (event.ratio >= SUBMIT_CHEER_RATIO) return reaction([CLIP.cheer]);
    if (event.ratio >= SUBMIT_OK_RATIO) return reaction([CLIP.idle3]);
    return reaction([CLIP.passout, CLIP.downOut]);
  }

  return {
    /** Returns a reaction to play, or null when the event is unknown/invalid. */
    react(event) {
      if (!isEvent(event)) return null;
      switch (event.type) {
        case 'home':
          return reaction([]);
        case 'poke':
          return reaction([CLIP.idle3]);
        case 'start':
          streak = 0;
          return reaction([CLIP.walk]);
        case 'answered':
          return answered(event);
        case 'examAnswered':
          return reaction([CLIP.walk]);
        case 'submitted':
          return submitted(event);
        default:
          return null;
      }
    },
  };
}
