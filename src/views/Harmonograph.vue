<script setup lang="ts">
import { ref } from 'vue';
import HarmonographCanvas from '@/components/HarmonographCanvas.vue';
import HarmonographControls from '@/components/HarmonographControls.vue';
import HarmonographToneSelector from '@/components/HarmonographToneSelector.vue';
import HarmonographTraceControls from '@/components/HarmonographTraceControls.vue';

const controlsVisible = ref(true);
</script>

<template>
    <section class="section">
        <div class="container">
            <div class="is-flex is-flex-direction-column is-align-items-center mb-6">
                <h1 class="title is-3 has-text-weight-bold">Harmonograph</h1>

            </div>

            <div class="columns is-variable is-3 harmonograph-layout">
                <div class="column" :class="{ 'is-two-thirds': controlsVisible }">
                    <HarmonographCanvas />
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

.harmonograph-layout {
    position: relative;
}

.controls-toggle-column {
    position: absolute;
    top: 0;
    right: 0;
}
</style>
