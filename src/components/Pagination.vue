<script setup lang="ts">

const props = defineProps<{
  currentPage: number,
  totalPages: number,
  freezePagination: boolean,
  itemsPerPage: number,
  itemsPerPageOptions?: number[]
}>()

const emit = defineEmits<{
  (e: 'page-changed', page: number): void,
  (e: 'items-per-page-changed', itemsPerPage: number): void
}>()


function goToPage(page: number) {
  if (page >= 1 && page <= props.totalPages) {
    emit('page-changed', page)
  }
}
</script>

<template>
  <nav class="pagination" role="navigation">
    Page: 
    <button
      class="pagination-previous"
      :disabled="currentPage === 1 || freezePagination"
      @click="goToPage(currentPage - 1)"
    >
      Previous
    </button>
    
    <ul class="pagination-list">
      <li v-for="page in totalPages" :key="page">
        <button
          class="pagination-link"
          :class="{ 'is-current': page === currentPage }"
          :disabled="props.freezePagination"
          @click="goToPage(page)"
        >
          {{ page }}
        </button>
      </li>
    </ul>

    <button
      class="pagination-next"
      :disabled="currentPage === totalPages || freezePagination"
      @click="goToPage(currentPage + 1)"
    >
      Next page
    </button>
  </nav>

  <nav v-if="itemsPerPageOptions" class="pagination" role="navigation">
    Items per page:
    <ul class="pagination-list">
      <li v-for="item in itemsPerPageOptions" :key="item">
         <button
          class="pagination-link"
          :class="{ 'is-current': item === itemsPerPage }"
          :disabled="props.freezePagination"
          @click="emit('items-per-page-changed', item)" >
            {{ item }}
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
nav {
  margin-left: 1.25rem;
  margin-right: 1.25rem;
  margin-top: 0.25rem;
  margin-bottom: 0.25rem;
}
</style>