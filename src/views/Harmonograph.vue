<script setup lang="ts">
import HarmonographCanvas from '@/components/HarmonographCanvas.vue';
import HarmonographControls from '@/components/HarmonographControls.vue';
import HarmonographTraceControls from '@/components/HarmonographTraceControls.vue';
</script>

<template>
    <section class="section">
        <div class="container">
            <div class="is-flex is-flex-direction-column is-align-items-center mb-6">
                <h1 class="title is-3 has-text-weight-bold">Harmonograph</h1>
                <p class="subtitle is-6 is-6" style="max-width: 640px;">
                    Two pure tones, one figure: the shape is the relation between them. Where a whole-number
                    ratio hides, the figure stands still; slide off the ratio and it turns, once per beat.
                </p>
            </div>

            <div class="columns is-variable is-3">
                <div class="column is-two-thirds">
                    <HarmonographCanvas />
                    <HarmonographTraceControls />
                </div>
                <div class="column">
                    <HarmonographControls />
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped></style>
