<script setup lang="ts">
import { watch } from 'vue';
import { useHarmonographStore } from '@/stores/harmonograph';
import { useNotificationStore } from '@/stores/notification';

const store = useHarmonographStore();
const notify = useNotificationStore();

const requireRenderedTrace = () => {
    if (store.prerenderProgress > 0) return true;
    notify.createNewItem({ type: 'info', message: 'Render first to enable playback.' });
    return false;
};

const controlTitle = (action: string, enabledTitle: string) => {
    if (store.ratio.isExact) return `${action} is unavailable for an exact ratio. Change one tone to enable it.`;
    if (store.prerendering) return `${action} is unavailable while pre-rendering.`;
    return enabledTitle;
};

watch(() => store.ratio.isExact, (isExact) => {
    if (isExact) store.stopAnimating();
});

const seekToStart = () => {
    store.stopAnimating();
    store.setTraceProgress(0);
};

const seekTrace = (value: number) => {
    store.stopAnimating();
    store.setTraceProgress(value);
};

const stepTrace = (amount: number) => {
    store.stopAnimating();
    store.setTraceProgress(store.traceProgress + amount);
};

const playBackward = () => {
    if (requireRenderedTrace()) store.startAnimating(-1);
};

const stop = () => {
    store.stopAnimating();
};

const playForward = () => {
    if (requireRenderedTrace()) store.startAnimating(1);
};

const renderAll = () => {
    if (!requireRenderedTrace()) return;
    store.stopAnimating();
    store.setTraceProgress(store.prerenderProgress);
};

const prerender = () => {
    if (store.prerendering) {
        store.finishPrerender();
        return;
    }
    store.beginPrerender();
};
</script>

<template>
    <div class="trace-panel" aria-label="Trace controls">
        <fieldset :disabled="store.prerendering" class="trace-control-set">
            <div class="primary-controls-row">
                <div class="trace-controls primary-trace-controls">
                <button class="button is-light" type="button" :title="controlTitle('Seeking', 'Fast forward to start')" aria-label="Fast forward to start" :disabled="store.ratio.isExact" @click="seekToStart">
                    <fa icon="angles-left" />
                </button>
                <button class="button is-light" type="button" :title="controlTitle('Backward playback', 'Play backwards')" aria-label="Play backwards" :disabled="store.ratio.isExact" @click="playBackward">
                    <fa icon="play" :rotation="180" />
                </button>
                <button class="button is-light" type="button" :title="controlTitle('Stopping the trace', 'Stop trace')" aria-label="Stop trace" :disabled="store.ratio.isExact" @click="stop">
                    <fa icon="stop" />
                </button>
                <button class="button is-light" type="button" :title="controlTitle('Forward playback', 'Play forwards')" aria-label="Play forwards" :disabled="store.ratio.isExact" @click="playForward">
                    <fa icon="play" />
                </button>
                <button class="button is-light" type="button" :title="controlTitle('Rendering the full trace', 'Render full trace')" aria-label="Render full trace" :disabled="store.ratio.isExact" @click="renderAll">
                    <fa icon="angles-right" />
                </button>
                </div>

                <div class="speed-control">
                    <div class="trace-progress-label">
                        <label for="playback-speed">Speed</label>
                        <span>{{ store.playbackSpeed.toFixed(2) }}×</span>
                    </div>
                    <input
                        id="playback-speed"
                        class="trace-progress-slider"
                        type="range"
                        min="0.1"
                        max="4"
                        step="0.01"
                        :value="store.playbackSpeed"
                        :disabled="store.ratio.isExact"
                        aria-label="Playback speed"
                        :title="controlTitle('Playback speed', 'Controls how quickly the prepared trace is played')"
                        @input="store.setPlaybackSpeed(Number(($event.target as HTMLInputElement).value))"
                    />
                </div>
            </div>

            <div class="step-controls-row">
                <div class="trace-controls step-trace-controls">
                <button class="button is-small is-light" type="button" :title="store.prerendering ? 'Stepping the trace is unavailable while pre-rendering.' : 'Step trace backward'" aria-label="Step trace backward" @click="stepTrace(-store.stepSize)">
                    <fa icon="backward-step" />
                </button>
                <button class="button is-small is-light" type="button" :title="store.prerendering ? 'Stepping the trace is unavailable while pre-rendering.' : 'Step trace forward'" aria-label="Step trace forward" @click="stepTrace(store.stepSize)">
                    <fa icon="forward-step" />
                </button>
                </div>
                <div class="step-size-control">
                    <div class="trace-progress-label">
                        <label for="step-size">Step size</label>
                        <span>{{ (store.stepSize * 100).toFixed(1) }} s</span>
                    </div>
                    <input
                        id="step-size"
                        class="trace-progress-slider"
                        type="range"
                        min="0.001"
                        max="0.1"
                        step="0.001"
                        :value="store.stepSize"
                        aria-label="Step size"
                        :title="store.prerendering ? 'Step size is unavailable while pre-rendering.' : 'Controls how far the step buttons move through the trace'"
                        @input="store.setStepSize(Number(($event.target as HTMLInputElement).value))"
                    />
                </div>
            </div>

            <div class="trace-progress">
                <div class="trace-progress-label">
                    <span>Stroke progress</span>
                    <span>
                        {{ (store.traceProgress * store.params.tMax).toFixed(2) }} / {{ store.params.tMax.toFixed(2) }} s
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
                    :disabled="store.ratio.isExact"
                    :title="controlTitle('Stroke progress', 'Choose the current stroke progress')"
                    aria-label="Stroke progress"
                    @input="seekTrace(Number(($event.target as HTMLInputElement).value))"
                />
                <div
                    class="prerender-progress"
                    :title="`Pre-rendered trace range: ${(store.prerenderProgress * 100).toFixed(0)}%. This shows how far playback has been prepared.`"
                >
                    <div class="prerender-progress-label">
                        <span>Pre-rendered range</span>
                        <span>{{ (store.prerenderProgress * 100).toFixed(0) }}%</span>
                    </div>
                    <progress
                        class="progress is-small is-info"
                        :value="store.prerenderProgress"
                        max="1"
                        aria-label="Pre-rendered trace range"
                    ></progress>
                </div>
            </div>

        </fieldset>

        <button class="button is-small is-light prerender-button" type="button" :title="store.ratio.isExact ? 'Pre-rendering is unavailable for an exact ratio. Change one tone to enable it.' : store.prerendering ? 'Cancel the current pre-rendering operation.' : 'Prepare the trace for playback'" :disabled="store.ratio.isExact" @click="prerender">
            <fa v-if="store.prerendering" icon="stop" />
            <fa v-else icon="wand-magic-sparkles" />
            <span>{{ store.prerendering ? 'Cancel pre-render' : 'Pre-render' }}</span>
        </button>
    </div>
</template>

<style scoped>
.trace-panel {
    margin-top: 0.75rem;
}

.trace-control-set {
    border: 0;
    margin: 0;
    padding: 0;
}

.trace-progress {
    margin-top: 0.75rem;
}

.trace-progress-label {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.25rem;
    color: #64748b;
    font-size: 0.75rem;
}

.trace-progress-slider {
    width: 100%;
    accent-color: #48c78e;
}

.prerender-progress {
    margin-top: 0.5rem;
}

.prerender-progress-label {
    display: flex;
    justify-content: space-between;
    color: #64748b;
    font-size: 0.7rem;
}

.prerender-progress .progress {
    margin: 0.2rem 0 0;
}

.primary-controls-row {
    position: relative;
    min-height: 3.25rem;
}

.primary-trace-controls {
    align-items: center;
    min-height: 3.25rem;
    justify-content: center;
}

.speed-control {
    padding: 0.25rem 0;
    position: absolute;
    top: 50%;
    right: 0;
    width: 9rem;
    transform: translateY(-50%);
}

.speed-control .trace-progress-label {
    margin-bottom: 0.1rem;
    font-size: 0.7rem;
}

.speed-control .trace-progress-slider {
    width: 100%;
}

.trace-controls {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
}

.primary-trace-controls .button {
    min-width: 2.75rem;
}

.step-controls-row {
    position: relative;
    min-height: 2.75rem;
    margin-top: 0.5rem;
}

.step-trace-controls {
    align-items: center;
    min-height: 2.75rem;
    margin-top: 0;
}

.step-size-control {
    padding: 0.25rem 0;
    position: absolute;
    top: 50%;
    right: 0;
    width: 9rem;
    transform: translateY(-50%);
}

.step-size-control .trace-progress-label {
    margin-bottom: 0.1rem;
    font-size: 0.7rem;
}

.step-size-control .trace-progress-slider {
    width: 100%;
}

@media (max-width: 560px) {
    .primary-controls-row {
        min-height: 0;
    }

    .primary-trace-controls,
    .step-trace-controls {
        min-height: 0;
    }

    .speed-control,
    .step-size-control {
        position: static;
        width: 100%;
        margin-top: 0.5rem;
        transform: none;
    }

    .step-controls-row {
        min-height: 0;
    }

    .step-size-control {
        position: static;
        width: 100%;
        margin-top: 0.5rem;
        transform: none;
    }
}

.prerender-button {
    display: flex;
    gap: 0.4rem;
    margin: 0.75rem auto 0;
}
</style>
