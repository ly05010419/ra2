// Keyboard shortcuts. Each key maps to one named action.
export const KEY_ACTIONS = {
  KeyQ: 'turnLeft',
  KeyE: 'turnRight',
  KeyV: 'toggleView',
  Space: 'pressPause',
  KeyR: 'reset',
  Escape: 'clearSelection',
  F8: 'toggleInputLog',
  KeyP: 'togglePerformance',
}
// Keys whose browser default (scrolling, devtools) must not run.
const PREVENT_DEFAULT = new Set(['Space', 'F8'])

/** Shortcuts stay off while typing, with modifier keys, or in the inspector. */
function shouldIgnoreKey(event, inspectorOpen) {
  return event.target.tagName === 'INPUT' || event.ctrlKey || event.metaKey || event.altKey || inspectorOpen
}

export function keyAction(event, inspectorOpen = false) {
  if (shouldIgnoreKey(event, inspectorOpen)) return null
  return KEY_ACTIONS[event.code] ?? null
}

export function bindKeyboard(actions) {
  window.onkeydown = event => {
    const action = keyAction(event, !!document.querySelector('#inspect'))
    if (!action) return
    if (PREVENT_DEFAULT.has(event.code)) event.preventDefault()
    actions[action]()
  }
}
