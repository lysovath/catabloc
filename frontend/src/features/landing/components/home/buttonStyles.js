// Shared class strings for homepage buttons. They build on the project's
// existing `.btn-pill` blue 3D style defined in index.css.
const focusRing =
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-black'

export const primaryButton = `btn-pill inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-bold text-white cursor-pointer ${focusRing}`

export const secondaryButton = `inline-flex items-center justify-center rounded-lg border border-black bg-white px-5 py-2.5 text-sm font-bold text-black cursor-pointer transition hover:bg-gray-100 motion-safe:hover:-translate-y-0.5 ${focusRing}`

export const keyboardFocus = focusRing
