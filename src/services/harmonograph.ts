import type {
    HarmonographParams,
    HarmonographPreset,
    RatioInfo
} from '@/interfaces/harmonograph';

export const TWO_PI = Math.PI * 2;

/** Upper bound on sampled points so a single stroke stays fast. */
export const MAX_STEPS = 120000;

/** Tolerance below which a ratio counts as "exact" (whole-number ratio). */
const EXACT_TOLERANCE = 1e-9;

/** Denominator cutoff K for the ratio scan (the video's cutoff-K idea). */
const RATIO_CUTOFF = 64;

const base = (freq2: number, extra: Partial<HarmonographParams> = {}): HarmonographParams => ({
    freq1: 220,
    freq2,
    amp1: 1,
    amp2: 1,
    phase1: 0,
    phase2: Math.PI / 2,
    damp1: 0,
    damp2: 0,
    tMax: 10,
    stepsPerSecond: 40960,
    ...extra
});

export const DEFAULT_PARAMS: HarmonographParams = base(330);

export const PRESETS: HarmonographPreset[] = [
    { name: 'octave', label: 'Octave (2:1)', params: base(440) },
    { name: 'fifth', label: 'Fifth (3:2)', params: base(330) },
    { name: 'fourth', label: 'Fourth (4:3)', params: base(220 * 4 / 3) },
    { name: 'majorThird', label: 'Major third (5:4)', params: base(275) },
    {
        name: 'pianoFifth',
        label: 'Piano fifth (12-TET)',
        params: base(220 * Math.pow(2, 7 / 12))
    },
    {
        name: 'dampedFifth',
        label: 'Damped fifth (3:2)',
        params: base(330, { damp1: 0.12, damp2: 0.12, tMax: 30 })
    }
];

/**
 * Samples the two-tone figure from the video's construction:
 * the second hand rides on the tip of the first. X uses sine (the scope's
 * "across" channel), Y uses cosine (the "up" channel), with optional
 * exponential damping per tone. Returns interleaved x,y pairs.
 */
export function sampleHarmonograph(params: HarmonographParams): Float32Array {
    const { freq1, freq2, amp1, amp2, phase1, phase2, damp1, damp2, tMax, stepsPerSecond } = params;

    if (amp1 <= 0 && amp2 <= 0) return new Float32Array(0);
    if (!(tMax > 0) || !(stepsPerSecond > 0)) return new Float32Array(0);

    const steps = Math.max(2, Math.min(MAX_STEPS, Math.ceil(tMax * stepsPerSecond)));
    const points = new Float32Array(steps * 2);

    const w1 = TWO_PI * freq1;
    const w2 = TWO_PI * freq2;
    const dt = tMax / steps;

    for (let i = 0; i < steps; i++) {
        const t = i * dt;
        const e1 = amp1 * Math.exp(-damp1 * t);
        const e2 = amp2 * Math.exp(-damp2 * t);
        points[i * 2] = e1 * Math.sin(w1 * t + phase1) + e2 * Math.sin(w2 * t + phase2);
        points[i * 2 + 1] = e1 * Math.cos(w1 * t + phase1) + e2 * Math.cos(w2 * t + phase2);
    }

    return points;
}

/** Largest outer radius of the figure — the scale bound used to fit it. */
export function maxRadius(params: HarmonographParams): number {
    const r = params.amp1 + params.amp2;
    return r > 0 ? r : 1;
}

/**
 * Finds the closest simple whole-number ratio p/q (q <= RATIO_CUTOFF) to
 * freq2/freq1 and derives the beat against that resonance — the video's
 * "winding time is one over the beat" quantity.
 */
export function nearestUnitRatio(value: number): { p: number; q: number } {
    const ratio = Math.min(1, Math.max(0, value));
    let bestP = 1;
    let bestQ = 1;
    let bestError = Infinity;

    for (let q = 1; q <= RATIO_CUTOFF; q++) {
        const p = Math.min(q, Math.max(1, Math.round(ratio * q)));
        const error = Math.abs(ratio - p / q);
        if (error < bestError) {
            bestError = error;
            bestP = p;
            bestQ = q;
        }
    }

    return { p: bestP, q: bestQ };
}

export function ratioInfo(freq1: number, freq2: number): RatioInfo {
    const ratio = freq2 / freq1;
    let bestP = 1;
    let bestQ = 1;
    let bestError = Infinity;

    for (let q = 1; q <= RATIO_CUTOFF; q++) {
        const p = Math.max(1, Math.round(ratio * q));
        const error = Math.abs(ratio - p / q);
        if (error < bestError) {
            bestError = error;
            bestP = p;
            bestQ = q;
        }
    }

    const beat = Math.abs(freq2 - (bestP / bestQ) * freq1);
    return {
        p: bestP,
        q: bestQ,
        error: bestError,
        beat,
        isExact: beat <= EXACT_TOLERANCE * freq1
    };
}
