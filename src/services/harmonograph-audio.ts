import type { HarmonographParams } from '@/interfaces/harmonograph';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let osc1: OscillatorNode | null = null;
let osc2: OscillatorNode | null = null;
let running = false;

function gainFor(amp: number): number {
    // Per-oscillator level so the two tones sum comfortably at full amps.
    return 0.06 * amp;
}

/** Starts both tones. Safe to call repeatedly — updates in place if already running. */
export function startAudio(params: HarmonographParams): void {
    if (!ctx) {
        ctx = new AudioContext();
        masterGain = ctx.createGain();
        masterGain.connect(ctx.destination);

        osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.connect(masterGain);
        osc1.start(ctx.currentTime);

        osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.connect(masterGain);
        osc2.start(ctx.currentTime);
    }

    running = true;

    if (ctx.state === 'suspended') {
        void ctx.resume();
    }

    if (osc1 && osc2) {
        osc1.frequency.setTargetAtTime(params.freq1, ctx.currentTime, 0.01);
        osc2.frequency.setTargetAtTime(params.freq2, ctx.currentTime, 0.01);
    }
    if (masterGain) {
        masterGain.gain.value = gainFor(params.amp1) + gainFor(params.amp2);
    }
}

/** Live-updates a running audio pair so you hear the beat while the figure turns. */
export function updateAudio(params: HarmonographParams): void {
    if (!ctx || !osc1 || !osc2 || !masterGain) return;
    osc1.frequency.setTargetAtTime(params.freq1, ctx.currentTime, 0.01);
    osc2.frequency.setTargetAtTime(params.freq2, ctx.currentTime, 0.01);
    masterGain.gain.value = gainFor(params.amp1) + gainFor(params.amp2);
}

/** Stops both tones. The context is closed; the next startAudio() rebuilds it. */
export function stopAudio(): void {
    // stop() throws InvalidStateError on a source that never started — guard with a flag.
    if (running) {
        osc1?.stop();
        osc2?.stop();
    }
    running = false;
    osc1 = null;
    osc2 = null;
    masterGain?.disconnect();
    masterGain = null;
    if (ctx) {
        void ctx.close();
        ctx = null;
    }
}
