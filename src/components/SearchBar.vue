<script setup lang="ts">
import { ref } from 'vue';

const searchQuery = ref('');

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

function handleFilter() {
    emit('update:modelValue', searchQuery.value);
  
}

function clearSearch() {
  searchQuery.value = '';
  handleFilter();
}
</script>

<template>
    <div class="field has-addons mx-5 my-1 ">
        <div class="control is-expanded">
            <input 
            class="input" 
            type="text" 
            placeholder="Search by title or description..." 
            v-model="searchQuery"
            @input="handleFilter" 
            />
        </div>
        <div class="control" v-if="searchQuery">
            <button class="button" @click="clearSearch" title="Clear search">✕</button>
        </div>
    </div>
    
</template>