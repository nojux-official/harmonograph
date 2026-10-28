import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { HarmonographParams, HarmonographPresetName } from '@/interfaces/harmonograph';
import { DEFAULT_PARAMS, PRESETS, ratioInfo } from '@/services/harmonograph';

const DEFAULT_STROKE_SECONDS = 2.5
const defaultProgressFor = (tMax: number) => (tMax > 0 ? Math.min(1, DEFAULT_STROKE_SECONDS / tMax) : 1)

export const useHarmonographStore = defineStore('harmonographStore', () => {
    const params = ref<HarmonographParams>({ ...DEFAULT_PARAMS })
    const activePreset = ref<HarmonographPresetName | null>('fifth')
    const animating = ref(false)
    const animationDirection = ref<1 | -1>(1)
    const traceProgress = ref(defaultProgressFor(DEFAULT_PARAMS.tMax))
    const playing = ref(false)
    const prerendering = ref(false)
    const prerenderProgress = ref(0)
    const playbackSpeed = ref(1)
    const stepSize = ref(0.01)
    const toneStepSize = ref(1)

    const ratio = computed(() => ratioInfo(params.value.freq1, params.value.freq2))

    function setParam(key: keyof HarmonographParams, value: number) {
        params.value = { ...params.value, [key]: value }
        activePreset.value = null
    }

    /** Set the other tone so the two frequencies have the requested p:q ratio. */
    function setExactRatio(source: 'freq1' | 'freq2', p: number, q: number): boolean {
        if (!Number.isInteger(p) || !Number.isInteger(q) || p <= 0 || q <= 0 || p > 64 || q > 64) return false

        return setRatioFromStable(source, source === 'freq1' ? p / q : q / p)
    }

    function setRatioFromStable(stable: 'freq1' | 'freq2', ratio: number): boolean {
        if (!Number.isFinite(ratio) || ratio <= 0) return false

        const stableFrequency = params.value[stable]
        const target = stableFrequency * ratio
        if (!Number.isFinite(target) || target < 20 || target > 20000) return false

        const targetKey = stable === 'freq1' ? 'freq2' : 'freq1'
        params.value = { ...params.value, [targetKey]: target }
        activePreset.value = null
        return true
    }

    /** Set the other tone so freq2 / freq1 equals the requested continuous ratio. */
    function setFrequencyRatio(source: 'freq1' | 'freq2', ratio: number): boolean {
        if (!Number.isFinite(ratio) || ratio <= 0 || ratio > 1) return false

        const sourceFrequency = params.value[source]
        const target = source === 'freq1'
            ? sourceFrequency * ratio
            : sourceFrequency / ratio

        if (!Number.isFinite(target) || target < 20 || target > 20000) return false

        const targetKey = source === 'freq1' ? 'freq2' : 'freq1'
        params.value = { ...params.value, [targetKey]: target }
        activePreset.value = null
        return true
    }

    function applyPartial(partial: Partial<HarmonographParams>) {
        params.value = { ...params.value, ...partial }
        activePreset.value = null
    }

    function applyPreset(name: HarmonographPresetName) {
        const preset = PRESETS.find((p) => p.name === name)
        if (!preset) return
        params.value = { ...preset.params }
        activePreset.value = name
        traceProgress.value = defaultProgressFor(preset.params.tMax)
    }

    function reset() {
        applyPreset('fifth')
    }

    function setTraceProgress(value: number) {
        traceProgress.value = Math.min(1, Math.max(0, value))
    }

    function setPlaybackSpeed(value: number) {
        playbackSpeed.value = Math.min(4, Math.max(0.25, value))
    }

    function setStepSize(value: number) {
        stepSize.value = Math.min(0.1, Math.max(0.001, value))
    }

    function setToneStepSize(value: number) {
        toneStepSize.value = Math.min(10, Math.max(0.01, value))
    }

    function stepTone(key: 'freq1' | 'freq2', direction: -1 | 1) {
        const frequency = params.value[key]
        const nextFrequency = Math.min(20000, Math.max(20, frequency + direction * toneStepSize.value))
        setParam(key, nextFrequency)
    }

    function startAnimating(direction: 1 | -1) {
        if (prerenderProgress.value <= 0) return
        if (direction === 1 && traceProgress.value >= prerenderProgress.value) {
            traceProgress.value = 0
        }
        if (direction === -1 && traceProgress.value <= 0) {
            traceProgress.value = prerenderProgress.value
        }
        animationDirection.value = direction
        animating.value = true
    }

    function stopAnimating() {
        animating.value = false
    }

    function beginPrerender() {
        stopAnimating()
        prerenderProgress.value = 0
        prerendering.value = true
    }

    function setPrerenderProgress(value: number) {
        prerenderProgress.value = Math.min(1, Math.max(0, value))
    }

    function finishPrerender() {
        prerendering.value = false
    }

    return {
        params,
        activePreset,
        animating,
        animationDirection,
        traceProgress,
        playing,
        prerendering,
        prerenderProgress,
        playbackSpeed,
        stepSize,
        toneStepSize,
        ratio,
        setParam,
        setExactRatio,
        setRatioFromStable,
        setFrequencyRatio,
        applyPartial,
        applyPreset,
        reset,
        startAnimating,
        stopAnimating,
        beginPrerender,
        finishPrerender,
        setPrerenderProgress,
        setPlaybackSpeed,
        setStepSize,
        setToneStepSize,
        stepTone,
        setTraceProgress
    }
})
