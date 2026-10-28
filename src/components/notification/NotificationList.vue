<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { useNotificationStore } from '@/stores/notification';
import Notification_item from './NotificationListItem.vue';

const notificationStore = useNotificationStore();

function deleteHandler(id?: number){
    if(id === undefined) return
    if(notificationStore.findItemById(id))
    {
        notificationStore.deleteItem(id)
    }
}

onMounted(() => {
    const interval = setInterval(() => {
        // oldest stored first
        deleteHandler(notificationStore.notifications[0]?.id)
    }, 6000);

    onBeforeUnmount(() => {
        clearInterval(interval);
    });
})
</script>

<template>
    <div class="notification-list">
        <Notification_item 
            v-for="notification in notificationStore.notifications.slice().reverse()" 
            :key="notification.id"
            :notification="notification" 
        />
    </div>
</template>

<style scoped>
.notification-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
}
.notification-list > .notification {
    min-width: 350px;
    margin: 0;
}
</style>