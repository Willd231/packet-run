// Soft, singing-bowl-ish tones made on the fly with the Web Audio API (no audio files to load).
// Off by default; Settings turns it on.
let ctx = null;

const TONES = {
  ok: {partials: [[528, 1], [792, .35], [1056, .12]], decay: 1.8},
  miss: {partials: [[196, 1], [294, .25]], decay: 1}
};

export function chime(kind) {
  const tone = TONES[kind];
  if (!tone) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    for (const [freq, amp] of tone.partials) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.07 * amp, t + 0.03);         // soft strike
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.decay);      // long, quiet fade
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + tone.decay + 0.05);
    }
  } catch {}
}
