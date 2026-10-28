export interface HarmonographParams {
    /** Frequency of the first tone in hertz (held constant, 220 Hz = A below middle C) */
    freq1: number
    /** Frequency of the second tone in hertz */
    freq2: number
    /** Amplitude of the first tone, 0–1 */
    amp1: number
    /** Amplitude of the second tone, 0–1 */
    amp2: number
    /** Phase offset of the first tone in radians */
    phase1: number
    /** Phase offset of the second tone in radians */
    phase2: number
    /** Exponential damping of the first tone, per second */
    damp1: number
    /** Exponential damping of the second tone, per second */
    damp2: number
    /** How long to draw the figure, in seconds */
    tMax: number
    /** Sampling density, samples per second of figure time */
    stepsPerSecond: number
}

export type HarmonographPresetName =
    | 'octave'
    | 'fifth'
    | 'fourth'
    | 'majorThird'
    | 'pianoFifth'
    | 'dampedFifth'

export interface HarmonographPreset {
    name: HarmonographPresetName
    label: string
    params: HarmonographParams
}

export interface RatioInfo {
    /** Numerator of the closest simple ratio p/q */
    p: number
    /** Denominator of the closest simple ratio p/q */
    q: number
    /** Exactness: 0 when the ratio matches p/q within tolerance */
    error: number
    /** Beat frequency against the closest resonance, in hertz */
    beat: number
    /** True when the ratio is exact within tolerance */
    isExact: boolean
}
