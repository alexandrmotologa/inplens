/**
 * DOM geometry properties that trigger synchronous layout recalculation when read.
 */
export const LAYOUT_TRIGGER_PROPERTIES: readonly string[] = [
  'offsetWidth',
  'offsetHeight',
  'offsetTop',
  'offsetLeft',
  'clientWidth',
  'clientHeight',
  'clientTop',
  'clientLeft',
  'scrollWidth',
  'scrollHeight',
  'scrollTop',
  'scrollLeft',
  'innerText',
] as const;

export const LAYOUT_TRIGGER_METHODS: readonly string[] = [
  'getBoundingClientRect',
  'getClientRects',
] as const;
