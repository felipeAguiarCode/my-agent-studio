// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { batchDelays, revealOnScroll } from '../../js/ui/reveal.js'

describe('batchDelays', () => {
  it('spaces a batch evenly from the lead-in', () => {
    expect(batchDelays(4, { start: 220, step: 60 })).toEqual([220, 280, 340, 400])
  })

  it('starts at zero by default', () => {
    expect(batchDelays(3)).toEqual([0, 60, 120])
  })

  it('has nothing to say about an empty batch', () => {
    expect(batchDelays(0)).toEqual([])
    expect(batchDelays(-2)).toEqual([])
  })
})

/**
 * A detached row of nodes to reveal.
 * @param {number} count
 * @returns {HTMLElement[]}
 */
function nodes(count) {
  return Array.from({ length: count }, () => document.createElement('div'))
}

/**
 * Install the three browser capabilities revealOnScroll needs — none of which
 * jsdom ships — and hand back the seams the tests drive.
 */
function installBrowser() {
  /** @type {((entries: unknown[]) => void) | null} */
  let notify = null
  /** @type {Element[]} */
  const observed = []
  /** @type {Element[]} */
  const unobserved = []
  /** @type {Array<{ el: Element, delay: number }>} */
  const entrances = []
  const disconnect = vi.fn()

  class FakeObserver {
    /** @param {(entries: unknown[]) => void} callback */
    constructor(callback) {
      notify = callback
    }
    /** @param {Element} target */
    observe(target) {
      observed.push(target)
    }
    /** @param {Element} target */
    unobserve(target) {
      unobserved.push(target)
    }
    disconnect() {
      disconnect()
    }
  }

  /*
   * The matchMedia stub in tests/setup.js answers `true` to any query with no
   * width feature in it, so `(prefers-reduced-motion: reduce)` reads as set and
   * every entrance in the app short-circuits under jsdom. Say plainly that this
   * reader did not ask for stillness; the reduced-motion test overrides it back.
   */
  vi.stubGlobal('matchMedia', (/** @type {string} */ media) => ({
    matches: false,
    media,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.stubGlobal('IntersectionObserver', FakeObserver)
  // Synchronous, so the observer is built and observing by the time the call
  // returns and no assertion has to wait for a frame.
  vi.stubGlobal('requestAnimationFrame', (/** @type {() => void} */ fn) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})

  // A plain function, not an arrow: the element under animation is `this`, and
  // which element got which delay is the whole point of the cascade.
  Element.prototype.animate = /** @type {never} */ (
    /** @type {unknown} */ (
      function animateStub(/** @type {unknown} */ _keyframes, /** @type {{ delay?: number }} */ options) {
        entrances.push({ el: /** @type {Element} */ (this), delay: options?.delay ?? 0 })
        return { cancel() {} }
      }
    )
  )

  return {
    observed,
    unobserved,
    entrances,
    disconnect,
    /** Report an intersection for exactly these targets, in this order. */
    enter: (/** @type {Element[]} */ targets) =>
      notify?.(targets.map((target) => ({ target, isIntersecting: true }))),
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  // @ts-expect-error — putting jsdom back the way it was found.
  delete Element.prototype.animate
})

describe('revealOnScroll', () => {
  it('hides nothing when the browser has no IntersectionObserver', () => {
    // jsdom ships none, so this is the untouched environment. The guarantee is
    // that a browser which cannot run the reveal still gets a readable page.
    const row = nodes(3)

    const stop = revealOnScroll(row)

    expect(typeof stop).toBe('function')
    for (const node of row) expect(node.style.opacity).toBe('')
  })

  it('hides nothing under prefers-reduced-motion', () => {
    installBrowser()
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }))
    const row = nodes(3)

    revealOnScroll(row)

    for (const node of row) expect(node.style.opacity).toBe('')
  })

  it('hides nothing when element.animate is missing', () => {
    installBrowser()
    // @ts-expect-error — the capability the entrance is built on, taken away.
    delete Element.prototype.animate
    const row = nodes(3)

    revealOnScroll(row)

    for (const node of row) expect(node.style.opacity).toBe('')
  })

  it('holds the nodes until they arrive, then hands them back', () => {
    const browser = installBrowser()
    const row = nodes(3)

    revealOnScroll(row)

    for (const node of row) expect(node.style.opacity).toBe('0')
    expect(browser.observed).toEqual(row)

    browser.enter(row)

    for (const node of row) expect(node.style.opacity).toBe('')
  })

  it('cascades a batch in reading order however the observer reports it', () => {
    const browser = installBrowser()
    const row = nodes(3)

    revealOnScroll(row, { start: 100, step: 50 })
    // An IntersectionObserver makes no promise about the order of its entries.
    browser.enter([row[2], row[0], row[1]])

    expect(browser.entrances).toEqual([
      { el: row[0], delay: 100 },
      { el: row[1], delay: 150 },
      { el: row[2], delay: 200 },
    ])
  })

  it('restarts the cascade for each batch, so a late block is not left waiting', () => {
    const browser = installBrowser()
    const row = nodes(4)

    revealOnScroll(row, { start: 0, step: 50 })
    browser.enter([row[0], row[1]])
    browser.enter([row[2], row[3]])

    expect(browser.entrances.map((entrance) => entrance.delay)).toEqual([0, 50, 0, 50])
  })

  it('reveals each node once and stops watching it', () => {
    const browser = installBrowser()
    const row = nodes(2)

    revealOnScroll(row)
    browser.enter(row)

    expect(browser.unobserved).toEqual(row)
    expect(browser.entrances).toHaveLength(2)

    // Scrolling back up and down again must not replay anything.
    browser.enter(row)

    expect(browser.entrances).toHaveLength(2)
  })

  it('ignores an entry that is only reported, not intersecting', () => {
    const browser = installBrowser()
    const row = nodes(2)

    revealOnScroll(row)
    browser.enter?.([])

    expect(browser.entrances).toHaveLength(0)
    expect(row[0].style.opacity).toBe('0')
  })

  it('leaves nothing hidden when it is disposed mid-flight', () => {
    const browser = installBrowser()
    const row = nodes(3)

    const stop = revealOnScroll(row)
    stop()

    expect(browser.disconnect).toHaveBeenCalled()
    for (const node of row) expect(node.style.opacity).toBe('')
  })

  it('hands everything back on its own if the reveal never arrives', () => {
    vi.useFakeTimers()
    try {
      installBrowser()
      const row = nodes(3)

      revealOnScroll(row)
      expect(row[0].style.opacity).toBe('0')

      vi.advanceTimersByTime(3000)

      for (const node of row) expect(node.style.opacity).toBe('')
    } finally {
      vi.useRealTimers()
    }
  })
})
