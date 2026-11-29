import structuredClonePolyfill from 'core-js-pure/stable/structured-clone.js'

// Read the native function without letting Babel substitute a second polyfill.
const { structuredClone = structuredClonePolyfill } = globalThis

export { structuredClone }
