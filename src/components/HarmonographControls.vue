<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue';
import { useHarmonographStore } from '@/stores/harmonograph';
import { useNotificationStore } from '@/stores/notification';
import { PRESETS } from '@/services/harmonograph';
import { startAudio, updateAudio, stopAudio } from '@/services/harmonograph-audio';
import type { HarmonographPresetName } from '@/interfaces/harmonograph';

const store = useHarmonographStore();
const notify = useNotificationStore();

const p = () => store.params;

const ratioText = (): string => {
    const r = store.ratio;
    if (r.isExact) {
        return `${r.p} : ${r.q} — exact ratio, the figure stands still`;
    }
    const turnTime = 1 / r.beat;
    return `≈ ${r.p} : ${r.q} · beat ${r.beat.toFixed(2)} Hz · one turn every ${turnTime.toFixed(2)} s`;
};

const applyPreset = (name: HarmonographPresetName) => {
    const preset = PRESETS.find((x) => x.name === name);
    if (!preset) return;
    store.applyPreset(name);
    notify.createNewItem({ type: 'info', message: `Preset applied: ${preset.label}` });
};

const randomize = () => {
    const top = 2 + Math.floor(Math.random() * 7); // 2..8
    const bottom = 1 + Math.floor(Math.random() * 3); // 1..3
    let freq2 = Math.min(880, Math.max(110, p().freq1 * top / bottom));
    const jitter = (Math.random() - 0.5) * 0.04 * freq2;
    freq2 = Math.min(880, Math.max(110, freq2 + jitter));

    store.applyPartial({
        freq2,
        amp2: 0.6 + Math.random() * 0.4,
        phase2: Math.random() * Math.PI * 2,
        damp2: Math.random() < 0.3 ? 0.15 : 0
    });
    notify.createNewItem({ type: 'info', message: 'Randomized a simple ratio near ' + `${top} : ${bottom}` });
};

const seekTrace = (value: number) => {
    // Stop the RAF loop before accepting manual position changes.
    store.animating = false;
    store.setTraceProgress(value);
};

const toggleSound = () => {
    if (store.playing) {
        stopAudio();
        store.playing = false;
    } else {
        startAudio(store.params);
        store.playing = true;
        notify.createNewItem({ type: 'info', message: 'Sound on — listen for the beat' });
    }
};

watch(
    () => store.params,
    (params) => {
        if (store.playing) updateAudio(params);
    },
    { deep: true }
);

onBeforeUnmount(() => {
    stopAudio();
});
</script>

<template>
    <div class="box p-5 harmonograph-controls">
        <div class="is-size-6 has-text-weight-semibold mb-4">Controls</div>

        <div class="notification is-info is-light mb-5 has-text-weight-medium">
            <span>{{ ratioText() }}</span>
        </div>

        <div class="field mb-5">
            <div class="mb-1 is-flex is-justify-content-space-between">
                <label class="label" for="freq2">Second tone</label>
                <span class="is-size-7 has-text-grey">{{ p().freq2.toFixed(2) }} Hz</span>
            </div>
            <input id="freq2" class="input" type="range" min="110" max="880" step="0.01"
                :value="p().freq2" @input="store.setParam('freq2', Number(($event.target as HTMLInputElement).value))" />
        </div>

        <div class="field mb-5">
            <div class="mb-1 is-flex is-justify-content-space-between">
                <label class="label" for="amp2">Amplitude</label>
                <span class="is-size-7 has-text-grey">{{ p().amp2.toFixed(2) }}</span>
            </div>
            <input id="amp2" class="input" type="range" min="0" max="1" step="0.01"
                :value="p().amp2" @input="store.setParam('amp2', Number(($event.target as HTMLInputElement).value))" />
        </div>

        <div class="field mb-5">
            <div class="mb-1 is-flex is-justify-content-space-between">
                <label class="label" for="phase2">Phase offset</label>
                <span class="is-size-7 has-text-grey">{{ (p().phase2 / Math.PI).toFixed(2) }}π</span>
            </div>
            <input id="phase2" class="input" type="range" min="0" max="6.2832" step="0.001"
                :value="p().phase2" @input="store.setParam('phase2', Number(($event.target as HTMLInputElement).value))" />
        </div>

        <div class="field mb-5">
            <div class="mb-1 is-flex is-justify-content-space-between">
                <label class="label" for="damp2">Damping</label>
                <span class="is-size-7 has-text-grey">{{ p().damp2.toFixed(3) }} /s</span>
            </div>
            <input id="damp2" class="input" type="range" min="0" max="1" step="0.005"
                :value="p().damp2" @input="store.setParam('damp2', Number(($event.target as HTMLInputElement).value))" />
        </div>

        <div class="mb-5">
            <span class="label">Presets</span>
            <div class="buttons">
                <button
                    v-for="preset in PRESETS"
                    :key="preset.name"
                    class="button is-small"
                    :class="store.activePreset === preset.name ? 'is-info' : 'is-light'"
                    @click="applyPreset(preset.name)"
                >
                    {{ preset.label }}
                </button>
            </div>
        </div>

        <div class="field trace-progress mb-5">
            <div class="mb-1 is-flex is-justify-content-space-between">
                <label class="label" for="trace-progress">Stroke progress</label>
                <span class="is-size-7 has-text-grey">
                    {{ (store.traceProgress * p().tMax).toFixed(2) }} / {{ p().tMax.toFixed(2) }} s
                </span>
            </div>
            <input
                id="trace-progress"
                class="trace-progress-slider"
                type="range"
                min="0"
                max="1"
                step="0.001"
                :value="store.traceProgress"
                @input="seekTrace(Number(($event.target as HTMLInputElement).value))"
            />
        </div>

        <div class="buttons">
            <button class="button is-small is-warning" @click="store.toggleAnimating()">
                {{ store.animating ? 'Pause trace' : 'Play trace' }}
            </button>
            <button class="button is-small is-light" @click="randomize()">
                Randomize
            </button>
            <button
                class="button is-small"
                :class="store.playing ? 'is-success' : 'is-light'"
                @click="toggleSound()"
            >
                {{ store.playing ? 'Sound on' : 'Play sound' }}
            </button>
            <button class="button is-small is-light" @click="store.reset()">
                Reset
            </button>
        </div>
    </div>
</template>

<style scoped>
.harmonograph-controls {
    max-width: 480px;
}

.trace-progress-slider {
    width: 100%;
    accent-color: #48c78e;
}
</style>
