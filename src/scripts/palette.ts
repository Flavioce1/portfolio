// The command palette of <CommandPalette />: filters the list as the visitor types and
// moves the highlight with the arrow keys. The list itself is already in the page.
// Focus stays in the text field the whole time; `aria-activedescendant` tells a screen
// reader which row is highlighted.

const dialog = document.querySelector<HTMLDialogElement>('.palette')!
const input = dialog.querySelector<HTMLInputElement>('.palette-input')!
const empty = dialog.querySelector<HTMLElement>('.palette-empty')!
const groups = [...dialog.querySelectorAll<HTMLElement>('[role="group"]')]
const options = [...dialog.querySelectorAll<HTMLAnchorElement>('[role="option"]')]
// What the visitor's words are compared with: the label and the hint of each row.
const texts = new Map(options.map((option) => [option, option.textContent!.toLowerCase()]))

let active: HTMLAnchorElement | undefined

const shown = () => options.filter((option) => !option.hidden)

function select(option: HTMLAnchorElement | undefined) {
  active?.setAttribute('aria-selected', 'false')
  active = option
  if (option) {
    option.setAttribute('aria-selected', 'true')
    option.scrollIntoView({ block: 'nearest' })
    input.setAttribute('aria-activedescendant', option.id)
  } else {
    input.removeAttribute('aria-activedescendant')
  }
}

/** Keeps the rows that contain every word typed, in any order. */
function filter() {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
  for (const option of options) {
    option.hidden = !words.every((word) => texts.get(option)!.includes(word))
  }
  for (const group of groups) {
    group.hidden = group.querySelector('[role="option"]:not([hidden])') === null
  }
  const rows = shown()
  empty.hidden = rows.length > 0
  select(rows[0])
}

function move(step: number) {
  const rows = shown()
  if (rows.length === 0) return
  const index = active ? rows.indexOf(active) : -1
  select(rows[(index + step + rows.length) % rows.length])
}

input.addEventListener('input', filter)
input.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    move(event.key === 'ArrowDown' ? 1 : -1)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    // A click on the link: the browser then opens it as it would any link.
    active?.click()
  }
})

for (const option of options) {
  option.addEventListener('pointermove', () => {
    if (active !== option) select(option)
  })
  option.addEventListener('click', (event) => {
    if (option.dataset.action === 'theme') {
      event.preventDefault()
      document.querySelector<HTMLButtonElement>('.theme-toggle')?.click()
    }
    dialog.close()
  })
}

// A click outside the box lands on the dialog element itself: its backdrop.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close()
})

export function open() {
  if (dialog.open) return
  input.value = ''
  filter()
  dialog.showModal()
}
