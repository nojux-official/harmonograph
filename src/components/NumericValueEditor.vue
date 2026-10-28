<script setup lang="ts">
import { ref } from 'vue';

const props = withDefaults(defineProps<{
    modelValue: number;
    label: string;
    min: number;
    max: number;
    step: number;
    unit?: string;
    decimals?: number;
}>(), {
    unit: '',
    decimals: 2
});

const emit = defineEmits<{
    'update:modelValue': [value: number];
}>();

const isOpen = ref(false);
const inputValue = ref('');
const error = ref('');

const formattedValue = () => `${props.modelValue.toFixed(props.decimals)}${props.unit}`;

const open = () => {
    inputValue.value = props.modelValue.toFixed(props.decimals);
    error.value = '';
    isOpen.value = true;
};

const close = () => {
    isOpen.value = false;
    error.value = '';
};

const apply = () => {
    const value = Number(inputValue.value);
    if (!Number.isFinite(value) || value < props.min || value > props.max) {
        error.value = `Enter a number between ${props.min} and ${props.max}.`;
        return;
    }

    emit('update:modelValue', value);
    close();
};
</script>

<template>
    <button
        class="numeric-value"
        type="button"
        :aria-label="`Edit ${label}: ${formattedValue()}`"
        :title="`Click to edit ${label}`"
        @click="open"
    >
        {{ formattedValue() }}
    </button>

    <div v-if="isOpen" class="modal is-active" role="dialog" aria-modal="true" aria-labelledby="numeric-value-dialog-title">
        <div class="modal-background" @click="close"></div>
        <div class="modal-card numeric-dialog">
            <header class="modal-card-head">
                <p id="numeric-value-dialog-title" class="modal-card-title">Set {{ label }}</p>
                <button class="delete" type="button" aria-label="Close" @click="close"></button>
            </header>
            <section class="modal-card-body">
                <label class="label" :for="`numeric-input-${label}`">Exact numeric value</label>
                <input
                    :id="`numeric-input-${label}`"
                    v-model="inputValue"
                    class="input"
                    type="number"
                    :min="min"
                    :max="max"
                    :step="step"
                    autofocus
                    @keyup.enter="apply"
                />
                <p v-if="error" class="help is-danger">{{ error }}</p>
            </section>
            <footer class="modal-card-foot is-justify-content-flex-end">
                <button class="button" type="button" @click="close">Cancel</button>
                <button class="button is-info" type="button" @click="apply">Apply</button>
            </footer>
        </div>
    </div>
</template>

<style scoped>
.numeric-value {
    padding: 0.1rem 0.35rem;
    border: 1px solid transparent;
    border-radius: 0.25rem;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font: inherit;
    font-variant-numeric: tabular-nums;
}

.numeric-value:hover,
.numeric-value:focus-visible {
    border-color: var(--bulma-link, #485fc7);
    background: var(--bulma-link-light, #eff1fa);
    outline: none;
}

.numeric-dialog {
    width: min(92vw, 420px);
}
</style>
