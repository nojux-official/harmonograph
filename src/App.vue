<script setup lang="ts">
import { useRoute } from 'vue-router';
import Navigation from './components/Navigation.vue';
import Notification_list from './components/notification/NotificationList.vue';

const route = useRoute();
</script>

<template>
    <Navigation />
    <RouterView :key="route.path" />
    <Notification_list class="notification-container" />
</template>

<style scoped>
.notification-container {
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 1000;
    max-width: 400px;
}
</style>
