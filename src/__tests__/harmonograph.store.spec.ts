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

    it('rejects a ratio that would exceed the frequency range', () => {
        const store = useHarmonographStore()
        store.setParam('freq1', 1000)

        expect(store.setExactRatio('freq1', 64, 1)).toBe(false)
        expect(store.params.freq2).toBe(330)
    })
})
