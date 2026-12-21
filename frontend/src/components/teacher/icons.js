import { createElement as h } from 'react'

// Each shape is [elementName, props].
function makeIcon(shapes, defaultSize = 'h-5 w-5') {
  return function Icon({ className = defaultSize }) {
    return h(
      'svg',
      {
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
        className,
      },
      shapes.map(([name, props], i) => h(name, { key: i, ...props })),
    )
  }
}

export const PlusIcon = makeIcon([['path', { d: 'M12 5v14M5 12h14' }]], 'h-6 w-6')

export const SearchIcon = makeIcon([
  ['circle', { cx: 11, cy: 11, r: 6 }],
  ['path', { d: 'm20 20-4.35-4.35' }],
])

export const UsersIcon = makeIcon([
  ['circle', { cx: 9, cy: 8, r: 3.5 }],
  ['path', { d: 'M2.5 20a6.5 6.5 0 0 1 13 0' }],
  ['path', { d: 'M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3a6.5 6.5 0 0 1 3.5 5.7' }],
])

export const MessageIcon = makeIcon([
  ['path', { d: 'M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-4 4V5a1 1 0 0 1 1-1Z' }],
])

export const MenuIcon = makeIcon([['path', { d: 'M4 6h16M4 12h16M4 18h16' }]], 'h-6 w-6')

export const CloseIcon = makeIcon([['path', { d: 'M6 18L18 6M6 6l12 12' }]], 'h-6 w-6')