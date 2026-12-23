export const defaults = [
  'KeyA',
  'KeyS',
  'KeyD',
  'Space',
  'ShiftLeft',
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
]
export const actions = [
  '低音区',
  '中音区',
  '高音区',
  '按住低头',
  '备用低头',
  '收管',
  '伸管',
  '按住排水',
]
export const keyName = (k) =>
  ({
    Space: '空格',
    ShiftLeft: '左 Shift',
    ShiftRight: '右 Shift',
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowDown: '↓',
    ArrowUp: '↑',
  })[k] || k.replace(/^(Key|Digit)/, '')
const allowed = (k) =>
  /^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space|Shift(Left|Right)|Comma|Period|Slash|Semicolon|BracketLeft|BracketRight|Minus|Equal|Numpad[0-9])$/.test(
    k,
  )
export const validKeys = (saved) =>
  Array.isArray(saved) &&
  saved.length === keys.length &&
  saved.every((k) => typeof k === 'string' && allowed(k)) &&
  new Set(saved).size === keys.length
export let keys = [...defaults]
try {
  const saved = JSON.parse(localStorage.getItem('bb.keys'))
  if (validKeys(saved)) keys = saved
} catch {}
export function assign(i, k) {
  if (!allowed(k)) return '请选择字母、数字、方向键、Shift、空格或标点'
  if (keys.includes(k) && keys[i] !== k)
    return '已分配给「' + actions[keys.indexOf(k)] + '」，请换一个键'
  keys[i] = k
  save()
  return ''
}
function save() {
  try {
    localStorage.setItem('bb.keys', JSON.stringify(keys))
  } catch {}
}
export function restoreKeys(saved) {
  if (!validKeys(saved)) return
  keys = [...saved]
  save()
}
export function reset() {
  keys = [...defaults]
  save()
}
export const name = (i) => keyName(keys[i])
export const bassKeys = () => [0, 1, 2].map(name).join(' ')
export const windKeys = () => name(5) + ' ' + name(6)
