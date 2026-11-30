# Haptic feedback on the web: how to recreate it (instructions for an AI)

**Goal:** make a web app or PWA give a small physical tap ("haptic feedback") at the right moments, on both Android and iPhone, with five kinds of tap, a user switch to turn it off, and respect for Reduce Motion.

**Read this first, then build.** Everything below is what the working implementation does and why. Do not invent a different approach unless one of the "Verify" steps fails.

## 0. What is known and what is not

| Platform | Mechanism | Status |
|---|---|---|
| **Android** (Chrome and other Chromium browsers, installed PWA) | `navigator.vibrate(pattern)` | Documented web API. Confirmed working on the designer's phone |
| **iPhone** (Safari and home-screen PWA, iOS 17.4 or later) | Toggle a hidden `<input type="checkbox" switch>`; Safari answers the toggle with the system's haptic tap | **Unofficial trick.** Based on how Safari 17.4's switch control behaves. Not guaranteed by Apple and may stop working. It has **not** been verified on a real iPhone by the team, so verify it (section 6) before relying on it |
| **iPhone, any iOS before 17.4** | Nothing available | Silent. No fallback |
| **Desktop browsers** | Nothing | Silent |
| **Native apps** | Platform haptic APIs | Section 7 |

Safari on iPhone does **not** implement `navigator.vibrate`, so there is no official web haptic API there. That is the only reason the switch trick exists.

## 1. The five kinds of tap

Define exactly five. Same kind for the same event, never a haptic on every touch.

| Kind | Meaning | Android vibration pattern (milliseconds: vibrate, pause, vibrate...) | iPhone (trick) |
|---|---|---|---|
| `selection` | Moving between choices (tab, chip, segmented control, switch) | `[6]` | 1 tap |
| `light` | A small action landed (send, hang up, long press that opens a menu) | `[10]` | 1 tap |
| `success` | Something finished (answered a call, purchase, backup) | `[12, 50, 12]` | 2 taps, 90 ms apart |
| `warning` | A confirmed removal (delete) | `[18, 60, 18]` | 2 taps, 90 ms apart |
| `error` | Something failed (message did not send, payment failed) | `[26, 40, 26, 40, 26]` | 2 taps, 90 ms apart |

On iPhone the trick gives one fixed-strength tap, so kinds can only differ by **how many taps**. As built, `selection` and `light` feel the same, and `success`, `warning` and `error` feel the same (two taps). If you want `error` to differ, make it three taps at 90 ms; that is an optional improvement, not what ships today.

## 2. The iPhone trick, exactly

1. Create **one** hidden `label` containing an `input` of `type="checkbox"` with the attribute `switch` (an empty attribute). Create it lazily the first time a haptic is needed and keep it for the life of the page. Append it to `document.body`.
2. To fire a tap, call `.click()` on the **label** (not the input). That toggles the switch, and Safari plays the haptic.
3. For the heavier kinds, call it a second time about 90 ms later.

**Hard requirements**
- **It must run inside a real user gesture.** Call it synchronously from a touch, click or pointer handler (or within a few seconds after one; browsers keep "transient user activation" briefly, which is why the second tap 90 ms later still works). A haptic fired from a timer, a network response that arrives long after, or on page load will do nothing. Fire it where the user's tap happens, at the same moment the visible change happens.
- **The element must exist and be rendered.** Do not use `display: none` or `visibility: hidden`; the control may then not respond. Hide it with a tiny size, `opacity: 0`, `pointer-events: none` and a position off screen instead.
- **Keep it out of accessibility and focus:** `aria-hidden="true"` on the label and `tabindex="-1"` on the input, so screen readers and keyboards never see it.
- The toggled state does not matter. You never read or reset it.
- Feature-check by device, not by browser name: iPhone, iPad and iPod match `/iPhone|iPad|iPod/` in the user agent. (An iPad that reports a desktop user agent will take the "no haptics" path unless you detect it another way.)

**Reference implementation** (framework-agnostic TypeScript; adapt names, keep the behavior):

```ts
export type Haptic = 'selection' | 'light' | 'success' | 'warning' | 'error'

const PATTERNS: Record<Haptic, number[]> = {
  selection: [6],
  light: [10],
  success: [12, 50, 12],
  warning: [18, 60, 18],
  error: [26, 40, 26, 40, 26],
}

// Tests and tools can watch or replace what a haptic does.
type Driver = (kind: Haptic) => void
let driver: Driver | null = null
export const setHapticDriver = (d: Driver | null) => { driver = d }

const isIos = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)

let tapper: HTMLLabelElement | null = null
function tapOnIos() {
  if (typeof document === 'undefined') return
  if (!tapper) {
    const label = document.createElement('label')
    label.setAttribute('aria-hidden', 'true')
    label.style.cssText = 'position:fixed;left:-100px;top:-100px;width:1px;height:1px;opacity:0;pointer-events:none'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('switch', '')
    input.tabIndex = -1
    label.appendChild(input)
    document.body.appendChild(label)
    tapper = label
  }
  tapper.click()
}

/** Replace with however your app stores the user's Haptics switch. */
declare function hapticsEnabled(): boolean

function allowed(): boolean {
  if (!hapticsEnabled()) return false
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  } catch { /* no matchMedia: carry on */ }
  return true
}

export function haptic(kind: Haptic): void {
  if (!allowed()) return
  if (driver) return driver(kind)
  try {
    if (isIos()) {
      tapOnIos()
      // Two taps for the heavier events, so they feel different from a selection.
      if (kind === 'success' || kind === 'warning' || kind === 'error') window.setTimeout(tapOnIos, 90)
    } else if ('vibrate' in navigator) {
      navigator.vibrate(PATTERNS[kind])
    }
  } catch {
    // haptics are a bonus, never an error
  }
}
```

## 3. Rules for using it (the product behavior)

- **Fire it in the same instant as the thing it matches**, inside the person's own touch. Never on its own, never later.
- **Never for:** scrolling, ordinary taps on buttons and list rows, typing, or anything that repeats many times a second. If it would fire many times a second, it does not fire.
- **One haptic per event.** Never two at once, and never one on top of an animation that already has one.
- **A "Haptics" switch** in settings (accessibility area), **on by default**. When off, nothing fires anywhere. Keep it on the device.
- **Off when the system's Reduce Motion is on.**
- **Failing silently is correct.** If the device cannot do it, nothing happens, no sound, no visual stand-in, no error.
- Haptics are a **bonus**: no feature may depend on them, and they must never throw. Wrap the call so a failure is swallowed.

**Where this app fires them** (copy the mapping, or apply the same logic to your events):

| Kind | Events |
|---|---|
| `selection` | Switching a tab. Choosing a filter chip or a segmented option. Flipping a switch. Pull to refresh reaching its trigger point. Swiping a list row far enough that the action is ready to run |
| `light` | Sending a message. Hanging up a call. A long press that opens a list row's actions. A long press that lifts a message into its menu. A row swipe that runs its action |
| `success` | Answering a call. A purchase completing. A backup finishing. A pull to refresh finishing |
| `warning` | Deleting a group. Deleting a message |
| `error` | A message that failed to send. A payment that failed |

Wire it at the **event handler**, not in rendering code, so it cannot fire during a re-render. For a switch, fire inside the change handler. For a tab bar, fire in the click handler and let the navigation continue.

## 4. Make it testable

- Keep the `driver` hook (section 2). In tests, install a driver that records the kinds, then assert on the list. Examples worth testing: fires when the setting is on; silent when the setting is off; silent when Reduce Motion is on (stub `matchMedia` to return `matches: true`).
- Do **not** try to unit-test the actual iPhone vibration. You can only check that the label was clicked.
- Add a tiny review tool or test page (section 6) so a human can feel each kind on a real phone.

## 5. Accessibility

- The hidden switch is `aria-hidden` and not focusable. Check that a screen reader does not announce it and that Tab skips it.
- The Haptics switch in settings has an accessible name ("Haptics") and explains itself ("A small tap you can feel for tabs, switches, sending and results").
- Respect Reduce Motion (section 3). Do not use haptics as the only signal for anything.

## 6. Verify on real devices (do this before saying it works)

Create a throwaway page with five buttons, one per kind, each calling `haptic('<kind>')` from its click handler. Open it on:

1. **An Android phone in Chrome.** Each button should vibrate; the five kinds should feel different (short tick, slightly longer tap, two quick taps, two firmer taps, three taps). If nothing happens, check the phone's vibration or touch-feedback setting and that Battery Saver is off.
2. **An iPhone on iOS 17.4 or later, in Safari.** Each button should give a tap; the last three should give two taps. If nothing happens:
   - Is iOS 17.4 or later? (Settings, General, About.)
   - Are system haptics on? (Settings, Sounds and Haptics, System Haptics.) The mute switch does not matter; this setting does.
   - Is `haptic()` called synchronously from the tap handler, not from a timer or after an `await`?
   - Is the hidden label in the DOM? Is it `display: none` by mistake?
   - Does the same page work from the home-screen app as well as from Safari?
3. **An iPhone on an older iOS and a desktop browser.** Nothing should happen and nothing should break (no console error).

Record which devices and OS versions you tested.

## 7. If you are building a native app instead

Do not use the web trick. Use the platform's haptic APIs and map the five kinds one to one:

| Kind | iPhone (UIKit) | Android | Flutter | React Native (Expo) |
|---|---|---|---|---|
| `selection` | Selection feedback generator | Clock tick / segment tick | `HapticFeedback.selectionClick()` | `selectionAsync()` |
| `light` | Impact feedback, light | Virtual key / keyboard tap | `HapticFeedback.lightImpact()` | `impactAsync(Light)` |
| `success` | Notification feedback, success | Confirm | `HapticFeedback.mediumImpact()` (no distinct type; use a short pattern if needed) | `notificationAsync(Success)` |
| `warning` | Notification feedback, warning | Long press / reject-style | `HapticFeedback.heavyImpact()` | `notificationAsync(Warning)` |
| `error` | Notification feedback, error | Reject | `HapticFeedback.vibrate()` or a three-tap pattern | `notificationAsync(Error)` |

The product rules in section 3 (when to fire, never on every touch, the Haptics switch, Reduce Motion) are the same in native.

## 8. Pitfalls checklist

- [ ] Fired from a real user gesture, synchronously.
- [ ] The hidden switch is rendered (tiny, transparent, off screen), not `display: none`.
- [ ] Created once, reused, not re-created per tap.
- [ ] Only five kinds, one haptic per event, never on scroll or ordinary taps.
- [ ] Haptics switch on by default and honored; Reduce Motion honored.
- [ ] Wrapped so it can never throw; silent where unsupported.
- [ ] A test driver exists; tests cover on, off and Reduce Motion.
- [ ] Verified on a real Android phone and a real iPhone (iOS 17.4 or later), results recorded.
- [ ] Documented as unofficial for iPhone, with a plan if Apple changes it (fall back to silence, never to anything noisy).
