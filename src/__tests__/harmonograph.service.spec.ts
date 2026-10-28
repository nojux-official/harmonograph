import { describe, it, expect } from 'vitest'

import {
    DEFAULT_PARAMS,
    PRESETS,
    MAX_STEPS,
    sampleHarmonograph,
    maxRadius,
    ratioInfo,
    nearestUnitRatio
} from '@/services/harmonograph'

describe('sampleHarmonograph', () => {
    it('returns no points when both amplitudes are zero', () => {
        const points = sampleHarmonograph({ ...DEFAULT_PARAMS, amp1: 0, amp2: 0 })
        expect(points.length).toBe(0)
    })

    it('returns no points for a non-positive duration or density', () => {
        expect(sampleHarmonograph({ ...DEFAULT_PARAMS, tMax: 0 }).length).toBe(0)
        expect(sampleHarmonograph({ ...DEFAULT_PARAMS, stepsPerSecond: -1 }).length).toBe(0)
    })

    it('respects the sampling step cap', () => {
        const points = sampleHarmonograph({ ...DEFAULT_PARAMS, tMax: 1000, stepsPerSecond: 1e6 })
        expect(points.length / 2).toBeLessThanOrEqual(MAX_STEPS)
    })

    it('keeps every point inside the amplitude bound (no damping)', () => {
        const points = sampleHarmonograph(DEFAULT_PARAMS)
        const bound = maxRadius(DEFAULT_PARAMS)
        for (let i = 0; i < points.length; i += 2) {
            const r = Math.hypot(points[i]!, points[i + 1]!)
            expect(r).toBeLessThanOrEqual(bound + 1e-4)
        }
    })

    it('closes the figure exactly at a 2:1 ratio', () => {
        // At an exact whole-number ratio the hands realign every cycle of tone 1,
        // so the curve closes: the sampled point at one full period of tone 1
        // coincides with the starting point.
        const params = { ...DEFAULT_PARAMS, freq2: DEFAULT_PARAMS.freq1 * 2, damp1: 0, damp2: 0 }
        const period1 = 1 / params.freq1
        const steps = Math.min(MAX_STEPS, Math.ceil(params.tMax * params.stepsPerSecond))
        const points = sampleHarmonograph(params)
        const dt = params.tMax / steps
        const i = Math.round(period1 / dt)

        expect(points[i * 2]!).toBeCloseTo(points[0]!, 6)
        expect(points[i * 2 + 1]!).toBeCloseTo(points[1]!, 6)
    })

    it('monotonically shrinks the outer envelope when damped', () => {
        const params = { ...DEFAULT_PARAMS, damp1: 0.3, damp2: 0.3 }
        const points = sampleHarmonograph(params)
        const n = points.length / 2
        const windowSize = Math.max(1, Math.floor(n / 4))

        const maxRadiusIn = (start: number, end: number): number => {
            let max = 0
            for (let i = start; i < end; i++) {
                max = Math.max(max, Math.hypot(points[i * 2]!, points[i * 2 + 1]!))
            }
            return max
        }

        const early = maxRadiusIn(0, windowSize)
        const late = maxRadiusIn(n - windowSize, n)
        expect(early).toBeGreaterThan(0)
        expect(late).toBeLessThan(early * 0.5)
    })
})

describe('nearestUnitRatio', () => {
    it('finds the closest simple ratio in the unit interval', () => {
        expect(nearestUnitRatio(0.75)).toEqual({ p: 3, q: 4 })
        expect(nearestUnitRatio(1)).toEqual({ p: 1, q: 1 })
    })
})

describe('ratioInfo', () => {
    it('detects an exact simple ratio', () => {
        const info = ratioInfo(220, 330)
        expect(info.p).toBe(3)
        expect(info.q).toBe(2)
        expect(info.isExact).toBe(true)
    })

    it('flags the piano fifth as a near miss with a small beat', () => {
        const info = ratioInfo(220, 220 * Math.pow(2, 7 / 12))
        expect(info.p).toBe(3)
        expect(info.q).toBe(2)
        expect(info.isExact).toBe(false)
        expect(info.beat).toBeGreaterThan(0)
        expect(info.beat).toBeLessThan(1)
    })
})

describe('presets', () => {
    it('each preset matches its documented ratio within 1e-6', () => {
        const expected: Record<string, number> = {
            octave: 2,
            fifth: 3 / 2,
            fourth: 4 / 3,
            majorThird: 5 / 4,
            pianoFifth: Math.pow(2, 7 / 12),
            dampedFifth: 3 / 2
        }
        for (const preset of PRESETS) {
            const ratio = preset.params.freq2 / preset.params.freq1
            expect(ratio).toBeCloseTo(expected[preset.name]!, 6)
        }
    })

    it('covers six distinct presets', () => {
        expect(PRESETS).toHaveLength(6)
    })
})
