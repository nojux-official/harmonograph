<script setup lang="ts">
import { ref } from 'vue';

const isActive = ref(false);

const toggleMenu = () => {
  isActive.value = !isActive.value;
};
</script>

<template>
    <nav class="navbar is-info has-shadow" role="navigation" aria-label="main navigation">
      <div class="navbar-brand">       
        <a 
          role="button" 
          class="navbar-burger" 
          :class="{ 'is-active': isActive }"
          aria-label="menu" 
          aria-expanded="false"
          @click="toggleMenu"
        >
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
        </a>
      </div>
    
      <div class="navbar-menu" :class="{ 'is-active': isActive }">
        <div class="navbar-start">
    
          <a class="navbar-item" href="/products">
            Products
          </a>
    
        </div>
        <div class="navbar-end">
          <div class="navbar-item">
            <div class="buttons">
              <a class="button is-light" href="/auth/register">
                <strong>Sign up</strong>
              </a>
              <a class="button is-light" href="/auth/login">
                Log in
              </a>
            </div>
          </div>
        </div>
      </div>
    </nav>

</template>
<style scoped></style>