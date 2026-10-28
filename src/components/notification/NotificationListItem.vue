<script setup lang="ts">
import { useNotificationStore } from '@/stores/notification';
import type { Notification } from '@/interfaces/notification';
    
const notificationCSS: Record<string, string> = {
    'primary' : 'is-primary',
    'info' : 'is-info',
    'success' : 'is-success',
    'warning' : 'is-warning',
    'error' : 'is-danger'
}

const props = defineProps<{
    notification: Notification
}>()

const notificationStore = useNotificationStore()

function deleteHandler(id: number | undefined){
    if(id === undefined) return
    if(notificationStore.findItemById(id))
    {
        notificationStore.deleteItem(id)
    }
}

</script>

<template>
    <div class = "notification is-info" :class="[notificationCSS[notification.type]]">
        <button class="delete" @click.prevent="deleteHandler(notification.id)"></button>
        {{ notification.message }}
    </div>
</template>

<style scoped=""></style>