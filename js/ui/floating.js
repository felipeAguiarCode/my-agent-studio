// @ts-check
/**
 * A card that floats over the page while something is hovered or focused: the
 * tools on the character sheet's summary, the numbers of a model in the brain
 * picker.
 *
 * It is drawn in the top layer (the Popover API) and placed in viewport
 * coordinates, so no scrolling column or rounded card around its trigger can
 * clip it. A browser without popovers gets `position: fixed`, which is the
 * same thing but for the top layer.
 *
 * Above its trigger, or below it when there is no room, and always inside the
 * viewport. With `followPointer` it sits above the mouse instead and moves with
 * it. Escape closes it (WCAG 1.4.13), and so does leaving or blurring the
 * trigger. One card can serve many triggers (the models of a list): what it
 * says is filled in by `onShow` each time it opens.
 *
 * The card is a picture of information its trigger already describes for
 * assistive technology (its text or its aria-describedby), so it may move,
 * follow the mouse and go away without anyone missing anything.
 */

const MARGIN = 8
/** Room for the cursor itself when the card has to go below the mouse. */
const CURSOR = 22
/** Time to cross the gap from a trigger into its card without it closing. */
const LEAVE_DELAY = 140

/**
 * @typedef {Object} FloatingCard
 * @property {(trigger: HTMLElement, onShow?: (trigger: HTMLElement) => void) => void} attach
 * @property {(trigger: HTMLElement) => void} show Open it on a trigger, at the
 *   last known pointer when it follows the mouse.
 * @property {() => void} hide
 * @property {() => HTMLElement | null} openOn The trigger it is open on, if any.
 */

/**
 * @param {HTMLElement} card
 * @param {{ followPointer?: boolean, gap?: number }} [options]
 * @returns {FloatingCard}
 */
export function floatingCard(card, { followPointer = false, gap = 10 } = {}) {
  const popover = typeof card.showPopover === 'function'
  if (popover) card.setAttribute('popover', 'manual')
  card.classList.add('float-card')
  if (followPointer) card.classList.add('float-card--pointer')

  /** @type {HTMLElement | null} */
  let current = null
  /** @type {{ x: number, y: number } | null} */
  let pointer = null
  /** @type {WeakMap<HTMLElement, (trigger: HTMLElement) => void>} */
  const fillers = new WeakMap()
  let leaveTimer = 0

  const place = () => {
    if (!current) return
    const width = card.offsetWidth
    const height = card.offsetHeight
    const rect = current.getBoundingClientRect()
    const at = followPointer && pointer ? pointer : null
    const x = at ? at.x : rect.left + rect.width / 2
    const above = (at ? at.y : rect.top) - gap - height
    const below = (at ? at.y + CURSOR : rect.bottom) + gap
    const top = above >= MARGIN ? above : below
    const left = Math.min(Math.max(x - width / 2, MARGIN), window.innerWidth - width - MARGIN)
    card.style.left = `${Math.round(Math.max(left, MARGIN))}px`
    card.style.top = `${Math.round(Math.max(Math.min(top, window.innerHeight - height - MARGIN), MARGIN))}px`
  }

  /** @param {KeyboardEvent} event */
  const onKey = (event) => {
    if (event.key === 'Escape') hide()
  }
  // A card beside its trigger follows it; one above the mouse stays with the
  // mouse, which did not move. If the page scrolled a different trigger under
  // it, the browser's own pointer events after the scroll move it there.
  const onScroll = () => place()

  /** @param {HTMLElement} trigger */
  function show(trigger) {
    window.clearTimeout(leaveTimer)
    const filler = fillers.get(trigger)
    current = trigger
    filler?.(trigger)
    if (!card.classList.contains('is-open')) {
      card.classList.add('is-open')
      if (popover && !card.matches(':popover-open')) card.showPopover()
      document.addEventListener('keydown', onKey)
      window.addEventListener('scroll', onScroll, true)
      window.addEventListener('resize', hide)
    }
    place()
  }

  function hide() {
    window.clearTimeout(leaveTimer)
    current = null
    if (!card.classList.contains('is-open')) return
    card.classList.remove('is-open')
    if (popover && card.matches(':popover-open')) card.hidePopover()
    document.removeEventListener('keydown', onKey)
    window.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('resize', hide)
  }

  /**
   * @param {HTMLElement} trigger
   * @param {(trigger: HTMLElement) => void} [onShow]
   */
  function attach(trigger, onShow) {
    if (onShow) fillers.set(trigger, onShow)

    trigger.addEventListener('pointerenter', (event) => {
      // A finger has no hover: a tap focuses, and the focus opens the card.
      if (event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      show(trigger)
    })
    trigger.addEventListener('pointermove', (event) => {
      if (!followPointer || event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      if (current === trigger) place()
    })
    trigger.addEventListener('pointerleave', () => {
      if (current !== trigger) return
      window.clearTimeout(leaveTimer)
      leaveTimer = window.setTimeout(() => {
        // Still focused from the keyboard: the card stays for the focus.
        if (!trigger.matches(':focus-visible')) hide()
      }, followPointer ? 0 : LEAVE_DELAY)
    })
    trigger.addEventListener('focusin', () => {
      // Clicking also focuses: a card the mouse already opened stays put.
      if (current === trigger) return
      if (!trigger.matches(':focus-visible')) return
      pointer = null
      show(trigger)
    })
    trigger.addEventListener('focusout', (event) => {
      const next = /** @type {Node | null} */ (event.relatedTarget)
      if (current === trigger && !(next && trigger.contains(next))) hide()
    })
  }

  return { attach, show, hide, openOn: () => current }
}
