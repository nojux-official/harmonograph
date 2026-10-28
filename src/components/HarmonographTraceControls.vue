<script setup lang="ts">
import { useHarmonographStore } from '@/stores/harmonograph';

const store = useHarmonographStore();
const TRACE_STEP = 0.01;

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
    store.startAnimating(-1);
};

const stop = () => {
    store.stopAnimating();
};

const playForward = () => {
    store.startAnimating(1);
};

const renderAll = () => {
    store.stopAnimating();
    store.setTraceProgress(1);
};
</script>

<template>
    <div class="trace-panel" aria-label="Trace controls">


        <div class="trace-controls primary-trace-controls">
            <button
                class="button is-light"
                type="button"
                title="Fast forward to start"
                aria-label="Fast forward to start"
                @click="seekToStart"
            >
                <fa icon="angles-left" />
            </button>
            <button
                class="button is-light"
                type="button"
                title="Play backwards"
                aria-label="Play backwards"
                @click="playBackward"
            >
                <fa icon="play" :rotation="180" />
            </button>
            <button
                class="button is-light"
                type="button"
                title="Stop trace"
                aria-label="Stop trace"
                @click="stop"
            >
                <fa icon="stop" />
            </button>
            <button
                class="button is-light"
                type="button"
                title="Play forwards"
                aria-label="Play forwards"
                @click="playForward"
            >
                <fa icon="play" />
            </button>
            <button
                class="button is-light"
                type="button"
                title="Render full trace"
                aria-label="Render full trace"
                @click="renderAll"
            >
                <fa icon="angles-right" />
            </button>
        </div>

        <div class="trace-controls step-trace-controls">
            <button
                class="button is-small is-light"
                type="button"
                title="Step trace backward"
                aria-label="Step trace backward"
                @click="stepTrace(-TRACE_STEP)"
            >
                <fa icon="backward-step" />
            </button>
            <button
                class="button is-small is-light"
                type="button"
                title="Step trace forward"
                aria-label="Step trace forward"
                @click="stepTrace(TRACE_STEP)"
            >
                <fa icon="forward-step" />
            </button>
        </div>
        <div class="trace-progress">
            <div class="trace-progress-label">
                <span>Stroke progress</span>
                <span>{{ (store.traceProgress * store.params.tMax).toFixed(2) }} / {{ store.params.tMax.toFixed(2) }} s</span>
            </div>
            <input
                id="trace-progress"
                class="trace-progress-slider"
                type="range"
                min="0"
                max="1"
                step="0.001"
                :value="store.traceProgress"
                aria-label="Stroke progress"
                @input="seekTrace(Number(($event.target as HTMLInputElement).value))"
            />
        </div>
    </div>
</template>

<style scoped>
.trace-panel {
    margin-top: 0.75rem;
}

.trace-progress {
    margin-bottom: 0.75rem;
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

.trace-controls {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
}

.primary-trace-controls .button {
    min-width: 2.75rem;
}

.step-trace-controls {
    margin-top: 0.5rem;
}
</style>
