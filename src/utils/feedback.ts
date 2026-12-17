let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSound(
  type: 'tap' | 'confirm' | 'unlock' | 'tick' | 'alarm' | 'victory' | 'defeat' | 'round',
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const tone = (
    freq: number,
    startOffset: number,
    duration: number,
    vol: number,
    wave: OscillatorType = 'sine',
    endFreq?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + duration);
    }
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.linearRampToValueAtTime(vol, now + startOffset + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  switch (type) {
    case 'tap':
      tone(660, 0, 0.045, 0.05, 'sine', 780);
      break;
    case 'confirm':
      tone(520, 0, 0.07, 0.06, 'triangle');
      tone(780, 0.05, 0.1, 0.065, 'triangle');
      break;
    case 'unlock':
      tone(440, 0, 0.08, 0.06, 'sine', 660);
      tone(880, 0.07, 0.14, 0.07, 'sine');
      break;
    case 'round':
      tone(493.88, 0, 0.08, 0.07, 'triangle');
      tone(659.25, 0.07, 0.14, 0.075, 'triangle');
      break;
    case 'tick':
      tone(980, 0, 0.04, 0.055, 'triangle');
      break;
    case 'alarm':
      tone(587.33, 0, 0.16, 0.09, 'triangle');
      tone(440, 0.16, 0.16, 0.09, 'triangle');
      tone(587.33, 0.32, 0.24, 0.09, 'triangle');
      break;
    case 'victory':
      // Warm celebratory major 9th arpeggio
      [523.25, 659.25, 783.99, 1046.5, 1174.66].forEach((freq, i) => {
        tone(freq, i * 0.09, 0.42, 0.085, 'triangle');
      });
      tone(1046.5, 0.36, 0.65, 0.07, 'sine');
      break;
    case 'defeat':
      [392, 349.23, 311.13, 261.63].forEach((freq, i) => {
        tone(freq, i * 0.14, 0.28, 0.07, 'sine');
      });
      break;
  }
}

export function triggerHaptic(
  pattern: 'light' | 'medium' | 'heavy' | 'unlock' | 'warning' | 'victory' | 'defeat',
  enabled: boolean
): void {
  if (!enabled) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;

  try {
    switch (pattern) {
      case 'light':
        navigator.vibrate(10);
        break;
      case 'medium':
        navigator.vibrate(22);
        break;
      case 'heavy':
        navigator.vibrate(38);
        break;
      case 'unlock':
        navigator.vibrate([14, 30, 26]);
        break;
      case 'warning':
        navigator.vibrate([40, 40, 40]);
        break;
      case 'victory':
        navigator.vibrate([25, 40, 25, 40, 70]);
        break;
      case 'defeat':
        navigator.vibrate([60, 50, 90]);
        break;
    }
  } catch {
    // Ignore restricted environments
  }
}
