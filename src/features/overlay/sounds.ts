import type { OverlaySettings } from "../../api/overlay";

/** Short alert sounds made in the browser, so there's no file to load on stream. */
const NOTES: Record<Exclude<OverlaySettings["sound"], "none">, { type: OscillatorType; notes: [hz: number, at: number, length: number][] }> = {
  coin: { type: "square", notes: [[988, 0, 0.09], [1319, 0.09, 0.45]] },
  chime: { type: "sine", notes: [[784, 0, 0.7], [988, 0.12, 0.7], [1175, 0.24, 0.9]] },
  pop: { type: "triangle", notes: [[520, 0, 0.08], [780, 0.07, 0.12]] },
};

let audio: AudioContext | null = null;

export function playSound(sound: OverlaySettings["sound"], volume: number) {
  if (sound === "none" || volume <= 0) return;
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const { type, notes } = NOTES[sound];
    // square waves are much louder than sines at the same level
    const peak = (volume / 100) * (type === "square" ? 0.16 : 0.45);
    for (const [hz, at, length] of notes) {
      const start = audio.currentTime + at;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = type;
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + length + 0.02);
    }
  } catch {
    /* no audio device: the alert still shows */
  }
}
