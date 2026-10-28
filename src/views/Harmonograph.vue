<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import HarmonographCanvas from '@/components/HarmonographCanvas.vue';
import HarmonographControls from '@/components/HarmonographControls.vue';
import HarmonographToneSelector from '@/components/HarmonographToneSelector.vue';
import HarmonographTraceControls from '@/components/HarmonographTraceControls.vue';

const controlsVisible = ref(true);
const mainCanvasContainer = ref<HTMLDivElement | null>(null);
const showMiniCanvas = ref(false);
let canvasObserver: IntersectionObserver | null = null;

onMounted(() => {
    if (typeof IntersectionObserver === 'undefined' || !mainCanvasContainer.value) return;

    canvasObserver = new IntersectionObserver(([entry]) => {
        showMiniCanvas.value = !entry?.isIntersecting;
    }, { threshold: 0.1 });
    canvasObserver.observe(mainCanvasContainer.value);
});

onBeforeUnmount(() => {
    canvasObserver?.disconnect();
    canvasObserver = null;
});
</script>

<template>
    <section class="section">
        <div class="container">
            <div class="is-flex is-flex-direction-column is-align-items-center mb-6">
                <h1 class="title is-3 has-text-weight-bold">Harmonograph</h1>

            </div>

            <div class="columns is-variable is-3 harmonograph-layout">
                <div class="column" :class="{ 'is-two-thirds': controlsVisible }">
                    <div ref="mainCanvasContainer">
                        <HarmonographCanvas />
                    </div>
                    <HarmonographTraceControls />
                    <HarmonographToneSelector />
                </div>
                <div v-if="controlsVisible" class="column controls-column">
                    <div class="is-flex is-justify-content-flex-end mb-2">
                        <button
                            class="button is-small is-light"
                            type="button"
                            aria-controls="harmonograph-controls"
                            :aria-expanded="controlsVisible"
                            @click="controlsVisible = false"
                        >
                            Hide controls
                        </button>
                    </div>
                    <div id="harmonograph-controls">
                        <HarmonographControls />
                    </div>
                    <div v-if="showMiniCanvas" class="mini-canvas-panel" aria-label="Sticky compact harmonograph">
                        <div class="mini-canvas-heading">Harmonograph preview</div>
                        <HarmonographCanvas compact />
                    </div>
                </div>
                <div v-else class="column is-narrow controls-toggle-column">
                    <button
                        class="button is-small is-light"
                        type="button"
                        aria-controls="harmonograph-controls"
                        :aria-expanded="controlsVisible"
                        @click="controlsVisible = true"
                    >
                        Show controls
                    </button>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped>
.controls-column {
    position: relative;
}

.mini-canvas-panel {
    position: sticky;
    top: 1rem;
    z-index: 5;
    margin-top: 1rem;
    padding: 0.75rem;
    border: 1px solid var(--bulma-border, #dbdbdb);
    border-radius: 0.5rem;
    background: var(--bulma-scheme-main, #fff);
    box-shadow: 0 0.5rem 1.5rem rgba(10, 10, 10, 0.12);
}

.mini-canvas-heading {
    margin-bottom: 0.5rem;
    color: var(--bulma-text-weak, #7a7a7a);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}

.harmonograph-layout {
    position: relative;
}

.controls-toggle-column {
    position: absolute;
    top: 0;
    right: 0;
}
</style>
