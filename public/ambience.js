const preference = 'nexus-ambience';
const barLength = 9.4;
const pans = [0, -0.31, 0.30, -0.44, 0.42];
const levels = [0.13, 0.082, 0.083, 0.066, 0.048];
const bars = [
  [[42, 49, 57, 61, 68], [[1.9, 66], [4.0, 69], [6.8, 73]]],
  [[45, 52, 57, 59, 64], [[2.5, 71], [5.6, 64]]],
  [[40, 52, 56, 59, 66], [[1.6, 68], [3.7, 71], [7.3, 66]]],
  [[47, 54, 57, 61, 64], [[2.8, 69], [6.2, 61]]],
  [[38, 45, 54, 57, 64], [[2.0, 66], [5.4, 73], [7.7, 69]]],
  [[44, 51, 54, 59, 63], [[3.6, 68], [6.2, 63]]],
];

function createScore(context, master) {
  const color = context.createBiquadFilter();
  color.type = 'lowpass';
  color.frequency.value = 1650;
  color.Q.value = 0.55;
  color.connect(master);

  const room = context.createConvolver();
  const length = Math.floor(context.sampleRate * 2.2);
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const samples = impulse.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      smooth = 0.74 * smooth + 0.26 * (Math.random() * 2 - 1);
      samples[i] = smooth * (1 - i / length) ** 3;
    }
  }
  room.buffer = impulse;
  const roomLevel = context.createGain();
  roomLevel.gain.value = 0.26;
  color.connect(room).connect(roomLevel).connect(master);

  function voice(note, start, amount, attack, hold, duration, pan, type = 'sine', detune = 0) {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    oscillator.detune.value = detune;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(amount, start + attack);
    envelope.gain.setValueAtTime(amount, start + hold);
    envelope.gain.setTargetAtTime(0, start + hold, (duration - hold) / 5);
    const stereo = context.createStereoPanner?.();
    oscillator.connect(envelope);
    if (stereo) {
      stereo.pan.value = pan;
      envelope.connect(stereo).connect(color);
    } else {
      envelope.connect(color);
    }
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      stereo?.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  return (index, start) => {
    const [chord, motif] = bars[index];
    chord.forEach((note, i) => {
      const pan = pans[i];
      const amount = levels[i];
      voice(note, start + 0.08 * i, amount, 2.5, 7.8, 13, pan);
      if (i > 0) voice(note, start + 0.22 * i, amount * 0.27, 3.7, 7.6, 13, -pan, 'triangle', i % 2 ? -4 : 4);
    });
    motif.forEach(([offset, note], i) => {
      const pan = i % 2 ? 0.23 : -0.19;
      voice(note, start + offset, 0.054, 0.12, 0.19, 3.3, pan, 'triangle');
      voice(note, start + offset + 0.43, 0.012, 0.18, 0.3, 2.9, -pan);
    });
  };
}

function savedSound(fallback = false) {
  try {
    return sessionStorage.getItem(preference) === 'on';
  } catch {
    return fallback;
  }
}

export function initAmbience(button) {
  if (!button) return;
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) {
    button.disabled = true;
    return;
  }

  let wanted = savedSound();
  let away = false;
  let context;
  let master;
  let playBar;
  let interval;
  let suspendTimer;
  let nextBar = 0;
  let bar = 0;
  const visible = () => !away && !document.hidden;
  const playing = () => wanted && visible() && context?.state === 'running';

  function schedule() {
    const now = context.currentTime;
    const start = Math.max(nextBar, now + 0.05);
    if (start > now + 0.9) return;
    playBar(bar, start);
    bar = (bar + 1) % bars.length;
    nextBar = start + barLength;
  }

  function sync() {
    const on = playing();
    button.setAttribute('aria-pressed', String(on));
    button.lastElementChild.textContent = on ? 'Ses açık' : 'Ses kapalı';
    button.setAttribute('aria-label', button.lastElementChild.textContent);
    if (on && !interval) {
      schedule();
      interval = setInterval(schedule, 280);
    } else if (!on && interval) {
      clearInterval(interval);
      interval = undefined;
    }
  }

  function refresh() {
    clearTimeout(suspendTimer);
    if (wanted && visible()) {
      if (!context) {
        try {
          context = new Audio();
          master = context.createGain();
          master.gain.value = 0;
          master.connect(context.destination);
          playBar = createScore(context, master);
          context.addEventListener('statechange', sync);
        } catch {
          wanted = false;
          button.disabled = true;
          void context?.close().catch(() => {});
          return;
        }
      }
      master.gain.setTargetAtTime(0.32, context.currentTime, 0.28);
      // A stored preference can still need a fresh click under the browser's autoplay policy.
      void context.resume().then(sync, sync);
    } else if (context) {
      const now = context.currentTime;
      const suspend = () => { void context.suspend().catch(sync); };
      if (visible()) {
        master.gain.setTargetAtTime(0, now, 0.12);
        suspendTimer = setTimeout(suspend, 670);
      } else {
        master.gain.setValueAtTime(0, now);
        suspend();
      }
    }
    sync();
  }

  button.addEventListener('click', () => {
    wanted = !playing();
    try {
      sessionStorage.setItem(preference, wanted ? 'on' : 'off');
    } catch {
      // Sound remains usable when storage is unavailable.
    }
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', () => {
    away = true;
    refresh();
  });
  window.addEventListener('pageshow', () => {
    if (!away) return;
    away = false;
    wanted = savedSound(wanted);
    refresh();
  });
  refresh();
}
