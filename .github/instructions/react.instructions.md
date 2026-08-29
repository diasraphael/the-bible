---

## applyTo: "**/*.{ts,tsx,js,jsx}"

# React Frontend Instructions

The frontend uses React 18+.

Follow the existing project architecture and conventions.

Prefer functional components and React Hooks for new code.

## State and Hooks

Check for:

* Incorrect state handling.
* Stale closures.
* Incorrect dependency arrays.
* Infinite render or effect loops.
* Incorrect derived state.
* Race conditions in asynchronous updates.

Do not recommend `useMemo` or `useCallback` purely as a micro-optimization.

Only flag unnecessary rendering when the impact is meaningful.

## Async and API Handling

Ensure appropriate handling of:

* Loading states.
* Success states.
* Empty states where relevant.
* API failures.
* Unexpected API responses.
* Stale responses.
* Concurrent requests when they can cause incorrect UI state.

Users should not be left with indefinitely loading or broken interfaces when requests fail.

## Component Architecture

Check for:

* Excessive prop drilling causing meaningful maintainability problems.
* Components with too many responsibilities.
* Tight coupling.
* State located at an inappropriate level.

Do not automatically recommend Redux, Zustand, or Context.

Prefer the simplest solution consistent with the existing application architecture.

## Accessibility

Check for meaningful accessibility problems:

* Missing semantic HTML.
* Interactive elements that cannot be used with a keyboard.
* Missing accessible names.
* Incorrect ARIA usage.
* Improper focus management.
* Meaningful images without appropriate alternative text.

Prefer native HTML semantics over unnecessary ARIA.

## Security

Check for:

* XSS.
* Unsafe HTML rendering.
* Unsafe rendering of user-controlled content.
* Sensitive information exposed in client code.
* Client-side authorization relied on as a security boundary.
* Unsafe redirects or URLs.

## TypeScript

When TypeScript is used:

* Preserve meaningful type safety.
* Avoid unnecessary `any`.
* Correctly handle nullable and optional values.
* Avoid unsafe type assertions unless justified.

## Testing

Test changed behavior where appropriate.

Prefer tests of observable behavior rather than implementation details.

Important UI behavior may include:

* Loading.
* Success.
* Failure.
* User interaction.
* Important edge cases.
