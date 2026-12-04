import { MaskMethod } from '../types';

// Masking is pure CSS keyed off classes on <body>, so switching method,
// hover-reveal or reveal-all never needs a re-render.

const METHODS: MaskMethod[] = ['blur', 'bar', 'mask'];
const REVEAL_ALL = 'nosey-reveal-all';
const HOVER_REVEAL = 'nosey-hover-reveal';
const ALL_CLASSES = [...METHODS.map(methodClass), REVEAL_ALL, HOVER_REVEAL];

export interface BodyState {
  method: MaskMethod;
  revealAll: boolean;
  revealOnHover: boolean;
}

export function applyBodyClasses(win: Window, state: BodyState): void {
  const body = win.document.body;
  for (const method of METHODS) {
    body.toggleClass(methodClass(method), method === state.method);
  }
  body.toggleClass(REVEAL_ALL, state.revealAll);
  // On touch screens :hover sticks after a tap, which would fight click-to-reveal.
  body.toggleClass(HOVER_REVEAL, state.revealOnHover && win.matchMedia('(hover: hover)').matches);
}

export function clearBodyClasses(win: Window): void {
  win.document.body.removeClasses(ALL_CLASSES);
}

function methodClass(method: MaskMethod): string {
  return `nosey-method-${method}`;
}
