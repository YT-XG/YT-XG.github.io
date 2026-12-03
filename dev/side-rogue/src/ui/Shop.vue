<script setup>
import { computed } from 'vue'
import { NModal, NButton, NTag } from 'naive-ui'
import { store } from '../store.js'
import { buy } from '../game/game.js'
import { iconUrl } from '../game/icons.js'

const emit = defineEmits(['update:show'])
function close() { emit('update:show', false) }
function canAfford(g) { return store.coins >= g.price }
function doBuy(g) { if (canAfford(g)) buy(g.id) }
const coins = computed(() => store.coins)
</script>

<template>
  <NModal :show="store.shopOpen" preset="card" title="🏪 流浪商人" style="width:640px;max-width:96vw" @update:show="v => emit('update:show', v)">
    <div class="shopbar">
      <span class="shopcoins">金币 {{ coins }}</span>
      <span class="shoptip">击杀怪物 / 开宝箱 / 讨伐 Boss 获得金币 · 按下 F 或点 X 关闭</span>
    </div>
    <div class="shopgrid">
      <div v-for="g in store.shop" :key="g.id" class="scard" :class="{ dim: !canAfford(g) }">
        <div class="stop"><img class="iimg shop" :src="iconUrl(Object.keys(g.give)[0])" alt=""><span class="sname">{{ g.name }}</span></div>
        <div class="sdesc">{{ g.desc }}</div>
        <div class="srow">
          <span class="price">{{ g.price }} 金</span>
          <NButton size="small" type="primary" :disabled="!canAfford(g)" @click="doBuy(g)">购买</NButton>
        </div>
      </div>
    </div>
    <div class="shopfx">
      <NButton size="small" quaternary @click="close">关闭</NButton>
    </div>
  </NModal>
</template>
