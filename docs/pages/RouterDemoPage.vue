<template>
  <SJFInput v-model="text" label="页面输入" placeholder="输入任意内容" />
</template>

<script setup vapor lang="ts">
import { ref } from 'vue'
import SJFInput from '@/components/Input/index.vue'

const text = ref('')
</script>
