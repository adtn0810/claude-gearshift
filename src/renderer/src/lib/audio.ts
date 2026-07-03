/**
 * WebAudio-synthesized gear-shift "clunk": a short low-pass-filtered noise
 * burst layered over a decaying ~70Hz sine. No audio files.
 * The AudioContext is created lazily on the first user gesture.
 */
let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx === null) {
    try {
      audioCtx = new AudioContext();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function playClunk(): void {
  const ac = getContext();
  if (ac === null) return;
  const t0 = ac.currentTime;

  // Low-frequency body: ~70Hz sine dropping in pitch, ~90ms exponential decay.
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(72, t0);
  osc.frequency.exponentialRampToValueAtTime(44, t0 + 0.09);
  const oscGain = ac.createGain();
  oscGain.gain.setValueAtTime(0.25, t0);
  oscGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
  osc.connect(oscGain);
  oscGain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + 0.11);

  // Mechanical impact: short filtered noise burst.
  const noiseLen = Math.max(1, Math.floor(ac.sampleRate * 0.05));
  const buffer = ac.createBuffer(1, noiseLen, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen);
  }
  const noise = ac.createBufferSource();
  noise.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.7;
  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0.22, t0);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ac.destination);
  noise.start(t0);
  noise.stop(t0 + 0.06);
}
