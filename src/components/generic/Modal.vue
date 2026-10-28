<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  title: string,
  isVisible: boolean
}>()

const emit = defineEmits<{
    (e: 'close'): void
    (e: 'error', message: string): void
}>()


</script>

<template>
    <div v-show="isVisible" class="modal is-active">
      <div class="modal-background" @click="emit('close')"></div>
      <div class="modal-card">
        <header class="modal-card-head">
          <p class="modal-card-title">{{ props.title }}</p>
          <button class="delete" aria-label="close" @click="emit('close')"></button>
        </header>
        
        <section class="modal-card-body">
          <slot></slot>
        </section>
        
        <footer class="modal-card-foot" >
          <button class="button" @click="emit('close')">Cancel</button>
        </footer>
      </div>
    </div>
</template>

<style scoped>
.modal-card {
  width: 95vw;
  height: 95vh;
}

.modal-card-foot{
  justify-content: space-between;
}

.preview-section {
  background-color: #f5f5f5;
  padding: 1rem;
  border-radius: 6px;
}
</style>