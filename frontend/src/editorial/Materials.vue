<template>
  <details class="materials" @toggle="sync">
    <summary>编辑材料 · 待办 {{ inbox.filter(s=>!s.applied).length }}</summary>
    <div class="composer">
      <label>业务记录 <select v-model="row" aria-label="业务记录"><option v-for="r in rows" :key="r.id" :value="r.id">#{{ r.id }} {{ r[meta.fields[0]] }}</option></select></label>
      <label>材料名称 <select v-model="form" aria-label="材料名称"><option v-for="d in outgoing" :key="d.form">{{d.form}}</option></select></label>
      <label>{{ route.subject }}<textarea v-model="draft" aria-label="材料正文" placeholder="可用 p、br、strong、em 排版"></textarea></label>
      <article data-testid="proof" v-html="typeset(draft).body"></article>
      <button class="btn primary" @click="submit">送交{{ MODULE_BY_KEY.get(route.target)?.name }}</button>
    </div>
    <p role="status">{{ message }}</p>
    <h3>收件夹</h3>
    <label>导入离线稿笺 <input type="file" accept=".json" @change="receive" /></label>
    <section v-for="s in inbox" :key="s.key" :data-form="s.form">
      <b>{{s.form}} · {{ s.ref }} · 第{{s.version}}稿</b>
      <article v-html="s.body"></article>
      <span v-if="s.applied">已用于 #{{s.applied}}</span>
      <button v-else class="btn" @click="use(s.key)">采用并{{s.action}}</button>
    </section>
    <h3>已送材料</h3>
    <section v-for="s in sent" :key="s.key"><b>{{s.form}} #{{s.row}} 第{{s.version}}稿</b><article v-html="s.body"></article><button class="btn" @click="edit(s)">另拟一稿</button> <button class="btn" @click="deliver(s)">下载稿笺</button></section>
  </details>
</template>
<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import type { EntryRow, ModuleMeta } from '../data/types'
import { MODULE_BY_KEY } from '../data/modules'
import { ROUTES } from './routes'
import { send, readSheets, type Sheet } from './dispatch'
import { collect, deliver } from './exchange'
import { accept } from './intake'
import { typeset } from './copy'
const props = defineProps<{meta:ModuleMeta; rows:EntryRow[]}>()
const emit = defineEmits(['changed'])
const outgoing = ROUTES.filter(s => s.source === props.meta.key)
const form = ref(outgoing[0].form), row = ref(1), draft=ref(''), message=ref('')
const route = computed(()=>outgoing.find(d=>d.form===form.value)!)
const materials = ref(readSheets())
const inbox = computed(()=>materials.value.filter(s=>s.target===props.meta.key))
const sent = computed(()=>materials.value.filter(s=>s.source===props.meta.key))
async function receive(event: Event){
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try { message.value=await collect(file,props.meta.key); sync() }
  catch(e){ message.value=String(e) }
  finally { input.value='' }
}
function sync(){materials.value=readSheets()}
function edit(s:Sheet){form.value=s.form;row.value=s.row;draft.value=s.body}
function submit(){
  try{ const s=send(route.value,row.value,draft.value);message.value=`已送交${s.form}第${s.version}稿`;sync() }
  catch(e){message.value=String(e)}
}
function use(key:string){
  try{message.value=accept(props.meta.key,key,row.value);sync();emit('changed')}
  catch(e){message.value=String(e)}
}
onMounted(()=>window.addEventListener('storage',sync))
onUnmounted(()=>window.removeEventListener('storage',sync))
</script>
<style scoped>
.materials{margin:15px 0;padding:14px;border:1px solid #c3cfd6;border-radius:6px;background:#fff;color:#193042}
summary{font-weight:600;cursor:pointer}.composer{display:grid;gap:12px;margin-top:12px}
select,textarea{font:inherit;border:1px solid #acbdc6;padding:6px;border-radius:4px}
textarea{width:100%;min-height:74px;display:block;box-sizing:border-box}article{overflow-wrap:anywhere;white-space:pre-wrap}
section{padding:12px;border-top:1px solid #dde3e6}button{justify-self:start}
</style>
