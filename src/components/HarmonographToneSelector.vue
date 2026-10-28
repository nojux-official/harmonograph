<script setup lang="ts">
import { computed, ref } from 'vue';
import { useHarmonographStore } from '@/stores/harmonograph';
import { nearestUnitRatio } from '@/services/harmonograph';
import NumericValueEditor from '@/components/NumericValueEditor.vue';

const store = useHarmonographStore();

const OCTAVE_NOTES = [
    { name: 'C4', frequency: 261.63 },
    { name: 'C♯4', frequency: 277.18 },
    { name: 'D4', frequency: 293.66 },
    { name: 'D♯4', frequency: 311.13 },
    { name: 'E4', frequency: 329.63 },
    { name: 'F4', frequency: 349.23 },
    { name: 'F♯4', frequency: 369.99 },
    { name: 'G4', frequency: 392.00 },
    { name: 'G♯4', frequency: 415.30 },
    { name: 'A4', frequency: 440.00 },
    { name: 'A♯4', frequency: 466.16 },
    { name: 'B4', frequency: 493.88 }
] as const;

type ToneKey = 'freq1' | 'freq2';


const toneLabels: Record<ToneKey, string> = {
    freq1: 'First tone',
    freq2: 'Second tone'
};

const tones = computed(() => [
    { key: 'freq1' as const, label: toneLabels.freq1, frequency: store.params.freq1 },
    { key: 'freq2' as const, label: toneLabels.freq2, frequency: store.params.freq2 }
]);

const nearestNote = (frequency: number) => {
    return OCTAVE_NOTES.reduce((nearest, note) =>
        Math.abs(note.frequency - frequency) < Math.abs(nearest.frequency - frequency) ? note : nearest
    );
};

const noteIsActive = (frequency: number, noteFrequency: number) =>
    Math.abs(frequency - noteFrequency) < 0.01;

const ratioSource = ref<ToneKey>('freq1');
const ratioNumerator = ref(3);
const ratioDenominator = ref(2);
const ratioError = ref('');
const nearRatioSource = ref<ToneKey>('freq1');
const nearRatio = ref(0.75);
const nearRatioExactOnly = ref(false);
const nearRatioImmediate = ref(true);
const nearRatioError = ref('');

const setTone = (key: ToneKey, frequency: number) => {
    store.setParam(key, frequency);
};

const stepTone = (key: ToneKey, direction: -1 | 1) => {
    store.stepTone(key, direction);
};

const applyExactRatio = () => {
    const applied = store.setExactRatio(
        ratioSource.value,
        ratioNumerator.value,
        ratioDenominator.value
    );

    ratioError.value = applied
        ? ''
        : 'Use positive whole numbers that keep both tones between 20 and 20,000 Hz.';
};

const setNearRatio = (value: number) => {
    const clamped = Math.min(1, Math.max(0, value));
    nearRatio.value = nearRatioExactOnly.value
        ? (() => {
            const nearest = nearestUnitRatio(clamped);
            return nearest.p / nearest.q;
        })()
        : clamped;
};

const toggleNearRatioExactOnly = () => {
    setNearRatio(nearRatio.value);
    if (nearRatioImmediate.value) applyNearRatio();
};

const applyNearRatio = () => {
    const applied = store.setFrequencyRatio(nearRatioSource.value, nearRatio.value);
    nearRatioError.value = applied
        ? ''
        : 'This ratio would put one tone outside the 20–20,000 Hz range.';
};

const handleNearRatioInput = (value: number) => {
    setNearRatio(value);
    if (nearRatioImmediate.value) applyNearRatio();
};

const handleNearRatioChange = () => {
    if (!nearRatioImmediate.value) applyNearRatio();
};
</script>

<template>
    <fieldset :disabled="store.prerendering" class="tone-selector" aria-label="Tone selector">
        <div class="tone-selector-heading">
            <div>
                <h2 class="is-size-6 has-text-weight-semibold">Tone selection</h2>
                <p class="is-size-7 has-text-grey">Choose a note, slide freely, or enter an exact frequency.</p>
            </div>
        </div>

        <section v-for="tone in tones" :key="tone.key" class="tone-card">
            <div class="tone-card-header">
                <div>
                    <h3 class="has-text-weight-semibold">{{ tone.label }}</h3>
                    <p class="tone-current-note">
                        {{ noteIsActive(tone.frequency, nearestNote(tone.frequency).frequency) ? nearestNote(tone.frequency).name : 'Custom frequency' }}
                    </p>
                </div>
                <NumericValueEditor
                    :model-value="tone.frequency"
                    :label="`${tone.label} frequency`"
                    :min="20"
                    :max="20000"
                    :step="0.01"
                    :decimals="2"
                    unit=" Hz"
                    @update:model-value="setTone(tone.key, $event)"
                />
            </div>

            <div class="note-grid" :aria-label="`${tone.label} musical notes`">
                <button
                    v-for="note in OCTAVE_NOTES"
                    :key="note.name"
                    type="button"
                    class="note-button"
                    :class="{ 'is-selected': noteIsActive(tone.frequency, note.frequency) }"
                    :aria-label="`${tone.label}: ${note.name}, ${note.frequency.toFixed(2)} Hz`"
                    :aria-pressed="noteIsActive(tone.frequency, note.frequency)"
                    @click="setTone(tone.key, note.frequency)"
                >
                    <span>{{ note.name }}</span>
                    <small>{{ note.frequency.toFixed(0) }}</small>
                </button>
            </div>

            <div class="tone-slider-row">
                <label class="sr-only" :for="`${tone.key}-slider`">{{ tone.label }} frequency</label>
                <input
                    :id="`${tone.key}-slider`"
                    class="tone-slider"
                    type="range"
                    min="110"
                    max="880"
                    step="0.01"
                    :value="tone.frequency"
                    @input="setTone(tone.key, Number(($event.target as HTMLInputElement).value))"
                />
            </div>

            <div class="tone-step-row">
                <div class="tone-controls">
                    <button
                        class="button is-small is-light"
                        type="button"
                        :title="`Decrease ${tone.label} by ${store.toneStepSize.toFixed(2)} Hz`"
                        :aria-label="`Decrease ${tone.label} by one step`"
                        @click="stepTone(tone.key, -1)"
                    >
                        <fa icon="backward-step" />
                    </button>
                    <button
                        class="button is-small is-light"
                        type="button"
                        :title="`Increase ${tone.label} by ${store.toneStepSize.toFixed(2)} Hz`"
                        :aria-label="`Increase ${tone.label} by one step`"
                        @click="stepTone(tone.key, 1)"
                    >
                        <fa icon="forward-step" />
                    </button>
                </div>
            </div>
        </section>
    </fieldset>

    <div class="tone-step-size">
        <div class="tone-step-label">
            <label for="tone-step-size">Tone step</label>
            <span>{{ store.toneStepSize.toFixed(2) }} Hz</span>
        </div>
        <input
            id="tone-step-size"
            class="tone-slider"
            type="range"
            min="0.01"
            max="10"
            step="0.01"
            :value="store.toneStepSize"
            aria-label="Tone step size"
            title="Controls how far the tone step buttons move"
            @input="store.setToneStepSize(Number(($event.target as HTMLInputElement).value))"
        />
    </div>

    <section class="exact-ratio" aria-labelledby="exact-ratio-heading">
        <h2 id="exact-ratio-heading" class="is-size-6 has-text-weight-semibold">Set an exact ratio</h2>
        <p class="is-size-7 has-text-grey mb-3">
            Keep one tone fixed and set the other automatically.
        </p>

        <div class="field">
            <label class="label is-size-7" for="ratio-source">Keep fixed</label>
            <div class="select is-fullwidth">
                <select id="ratio-source" v-model="ratioSource">
                    <option value="freq1">First tone</option>
                    <option value="freq2">Second tone</option>
                </select>
            </div>
        </div>

        <div class="ratio-inputs">
            <div class="field">
                <label class="label is-size-7" for="ratio-numerator">Numerator</label>
                <input
                    id="ratio-numerator"
                    v-model.number="ratioNumerator"
                    class="input"
                    type="number"
                    min="1"
                    max="64"
                    step="1"
                />
            </div>
            <span class="ratio-separator" aria-hidden="true">:</span>
            <div class="field">
                <label class="label is-size-7" for="ratio-denominator">Denominator</label>
                <input
                    id="ratio-denominator"
                    v-model.number="ratioDenominator"
                    class="input"
                    type="number"
                    min="1"
                    max="64"
                    step="1"
                />
            </div>
        </div>

        <button class="button is-info is-small" type="button" @click="applyExactRatio">
            Apply {{ ratioNumerator }}:{{ ratioDenominator }}
        </button>
        <p v-if="ratioError" class="help is-danger">{{ ratioError }}</p>
    </section>

    <section class="exact-ratio near-ratio" aria-labelledby="near-ratio-heading">
        <h2 id="near-ratio-heading" class="is-size-6 has-text-weight-semibold">Set a near ratio</h2>
        <p class="is-size-7 has-text-grey mb-3">
            Choose any ratio from 0 to 1; the other tone will be adjusted automatically.
        </p>

        <div class="field">
            <label class="label is-size-7" for="near-ratio-source">Keep fixed</label>
            <div class="select is-fullwidth">
                <select id="near-ratio-source" v-model="nearRatioSource" @change="applyNearRatio">
                    <option value="freq1">First tone</option>
                    <option value="freq2">Second tone</option>
                </select>
            </div>
        </div>

        <div class="tone-step-label near-ratio-label">
            <label for="near-ratio-slider">Frequency ratio</label>
            <span>{{ nearRatio.toFixed(3) }}</span>
        </div>
        <input
            id="near-ratio-slider"
            class="tone-slider near-ratio-slider"
            type="range"
            min="0"
            max="1"
            step="0.001"
            :value="nearRatio"
            aria-label="Frequency ratio from zero to one"
            title="Choose the frequency ratio between the two tones"
            @input="handleNearRatioInput(Number(($event.target as HTMLInputElement).value))"
            @change="handleNearRatioChange"
        />

        <label class="checkbox near-ratio-immediate-option">
            <input v-model="nearRatioImmediate" type="checkbox" />
            Render immediately while dragging
        </label>

        <label class="checkbox near-ratio-exact-option">
            <input
                v-model="nearRatioExactOnly"
                type="checkbox"
                @change="toggleNearRatioExactOnly"
            />
            Only allow exact simple ratios
        </label>

        <p v-if="nearRatioError" class="help is-danger">{{ nearRatioError }}</p>
    </section>

</template>

<style scoped>
.tone-selector {
    margin-top: 1.5rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--bulma-border, #dbdbdb);
}

.tone-selector-heading {
    margin-bottom: 1rem;
}

.tone-card + .tone-card {
    margin-top: 1.25rem;
}

.exact-ratio {
    margin-top: 1.5rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--bulma-border, #dbdbdb);
}

.near-ratio {
    margin-top: 1rem;
}

.near-ratio-label {
    margin-top: 0.75rem;
}

.near-ratio-slider {
    height: 1.25rem;
}

.near-ratio-immediate-option,
.near-ratio-exact-option {
    display: block;
    margin-top: 0.75rem;
    font-size: 0.8rem;
}

.near-ratio-immediate-option input,
.near-ratio-exact-option input {
    margin-right: 0.4rem;
}

.near-ratio-button {
    margin-top: 0.75rem;
}

.ratio-inputs {
    display: flex;
    align-items: end;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
}

.ratio-inputs .field {
    flex: 1;
    margin-bottom: 0;
}

.ratio-separator {
    padding-bottom: 0.55rem;
    font-weight: 600;
}

.tone-card {
    padding: 1rem;
    border: 1px solid var(--bulma-border, #dbdbdb);
    border-radius: 0.5rem;
    background: var(--bulma-background, #fff);
}

.tone-card-header,
.tone-slider-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
}

.tone-current-note {
    min-height: 1.25rem;
    color: var(--bulma-text-weak, #7a7a7a);
    font-size: 0.75rem;
}

.tone-frequency {
    white-space: nowrap;
    color: var(--bulma-text-strong, #363636);
    font-size: 0.8rem;
    font-variant-numeric: tabular-nums;
}

.note-grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.35rem;
    margin: 0.9rem 0;
}

.note-button {
    min-height: 2.65rem;
    padding: 0.25rem;
    border: 1px solid var(--bulma-border, #dbdbdb);
    border-radius: 0.3rem;
    background: var(--bulma-scheme-main, #fff);
    color: var(--bulma-text, #4a4a4a);
    cursor: pointer;
    font-size: 0.75rem;
}

.note-button:hover,
.note-button:focus-visible {
    border-color: var(--bulma-link, #485fc7);
}

.note-button.is-selected {
    border-color: var(--bulma-info, #3e8ed0);
    background: var(--bulma-info-light, #eff5fb);
    color: var(--bulma-info-dark, #296fa8);
    font-weight: 600;
}

.note-button small {
    display: block;
    font-size: 0.65rem;
    opacity: 0.7;
}

.tone-slider {
    flex: 1;
    min-width: 0;
    accent-color: var(--bulma-info, #3e8ed0);
}

.tone-step-row {
    margin-top: 0.75rem;
}

.tone-controls {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
}

.tone-controls .button {
    min-width: 2.5rem;
}

.tone-step-size {
    margin-top: 1rem;
}

.tone-step-label {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.25rem;
    color: var(--bulma-text-weak, #7a7a7a);
    font-size: 0.75rem;
}

.tone-step-size .tone-slider {
    width: 100%;
}

.sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}

@media (max-width: 360px) {
    .note-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}
</style>
