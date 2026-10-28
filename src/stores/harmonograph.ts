import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { HarmonographParams, HarmonographPresetName } from '@/interfaces/harmonograph';
import { DEFAULT_PARAMS, PRESETS, ratioInfo } from '@/services/harmonograph';

export const useHarmonographStore = defineStore('harmonographStore', () => {
    const params = ref<HarmonographParams>({ ...DEFAULT_PARAMS })
    const activePreset = ref<HarmonographPresetName | null>('fifth')
    const animating = ref(false)
    const playing = ref(false)

    const ratio = computed(() => ratioInfo(params.value.freq1, params.value.freq2))

    function setParam(key: keyof HarmonographParams, value: number) {
        params.value = { ...params.value, [key]: value }
        activePreset.value = null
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
    }

    function reset() {
        applyPreset('fifth')
    }

    function toggleAnimating() {
        animating.value = !animating.value
    }

    return {
        params,
        activePreset,
        animating,
        playing,
        ratio,
        setParam,
        applyPartial,
        applyPreset,
        reset,
        toggleAnimating
    }
})
