import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useHarmonographStore } from '@/stores/harmonograph'

describe('harmonograph store exact ratios', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
    })

    it('sets the second tone from the first tone', () => {
        const store = useHarmonographStore()

        expect(store.setExactRatio('freq1', 5, 4)).toBe(true)
        expect(store.params.freq2).toBe(275)
        expect(store.ratio.isExact).toBe(true)
    })

    it('sets the first tone from the second tone', () => {
        const store = useHarmonographStore()

        expect(store.setExactRatio('freq2', 3, 2)).toBe(true)
        expect(store.params.freq1).toBe(220)
        expect(store.ratio.isExact).toBe(true)
    })

    it('sets a continuous ratio while keeping the selected tone stable', () => {
        const store = useHarmonographStore()

        expect(store.setFrequencyRatio('freq1', 0.75)).toBe(true)
        expect(store.params.freq1).toBe(220)
        expect(store.params.freq2).toBe(165)

        expect(store.setFrequencyRatio('freq2', 0.5)).toBe(true)
        expect(store.params.freq2).toBe(165)
        expect(store.params.freq1).toBe(330)
    })

    it('rejects a zero ratio or a ratio outside the frequency range', () => {
        const store = useHarmonographStore()

        expect(store.setFrequencyRatio('freq1', 0)).toBe(false)
        expect(store.setFrequencyRatio('freq1', 0.01)).toBe(false)
    })

    it('steps a tone by the configured amount and clamps its frequency', () => {
        const store = useHarmonographStore()

        store.setToneStepSize(2.5)
        store.stepTone('freq1', 1)
        expect(store.params.freq1).toBe(222.5)

        store.setParam('freq1', 20)
        store.stepTone('freq1', -1)
        expect(store.params.freq1).toBe(20)
    })

    it('rejects a ratio that would exceed the frequency range', () => {
        const store = useHarmonographStore()
        store.setParam('freq1', 1000)

        expect(store.setExactRatio('freq1', 64, 1)).toBe(false)
        expect(store.params.freq2).toBe(330)
    })
})
