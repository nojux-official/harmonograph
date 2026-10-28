<script setup lang="ts">
import { computed, ref } from 'vue';
import { useHarmonographStore } from '@/stores/harmonograph';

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

const frequencyInput = ref('');
const editingTone = ref<ToneKey | null>(null);
const frequencyError = ref('');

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

const setTone = (key: ToneKey, frequency: number) => {
    store.setParam(key, frequency);
};

const openFrequencyDialog = (key: ToneKey) => {
    editingTone.value = key;
    frequencyInput.value = store.params[key].toFixed(2);
    frequencyError.value = '';
};

const closeFrequencyDialog = () => {
    editingTone.value = null;
    frequencyError.value = '';
};

const applyFrequency = () => {
    const frequency = Number(frequencyInput.value);
    if (!Number.isFinite(frequency) || frequency < 20 || frequency > 20000) {
        frequencyError.value = 'Enter a frequency between 20 and 20,000 Hz.';
        return;
    }

    if (editingTone.value) setTone(editingTone.value, frequency);
    closeFrequencyDialog();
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
                <output class="tone-frequency">{{ tone.frequency.toFixed(2) }} Hz</output>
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
                <button class="button is-small is-light" type="button" @click="openFrequencyDialog(tone.key)">
                    Enter Hz
                </button>
            </div>
        </section>
    </fieldset>

    <div v-if="editingTone" class="modal is-active" role="dialog" aria-modal="true" aria-labelledby="frequency-dialog-title">
        <div class="modal-background" @click="closeFrequencyDialog"></div>
        <div class="modal-card frequency-dialog">
            <header class="modal-card-head">
                <p id="frequency-dialog-title" class="modal-card-title">Set {{ toneLabels[editingTone] }}</p>
                <button class="delete" type="button" aria-label="Close" @click="closeFrequencyDialog"></button>
            </header>
            <section class="modal-card-body">
                <label class="label" for="frequency-input">Frequency in hertz</label>
                <input
                    id="frequency-input"
                    v-model="frequencyInput"
                    class="input"
                    type="number"
                    min="20"
                    max="20000"
                    step="0.01"
                    autofocus
                    @keyup.enter="applyFrequency"
                />
                <p v-if="frequencyError" class="help is-danger">{{ frequencyError }}</p>
            </section>
            <footer class="modal-card-foot is-justify-content-flex-end">
                <button class="button" type="button" @click="closeFrequencyDialog">Cancel</button>
                <button class="button is-info" type="button" @click="applyFrequency">Apply frequency</button>
            </footer>
        </div>
    </div>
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

.frequency-dialog {
    width: min(92vw, 420px);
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
