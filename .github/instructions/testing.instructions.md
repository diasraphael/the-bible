---

## applyTo: "**/*.{py,ts,tsx,js,jsx}"

# Testing Instructions

Review whether changed behavior has appropriate test coverage.

Focus on meaningful coverage rather than arbitrary coverage percentages.

Consider tests for:

* New behavior.
* Changed behavior.
* Important edge cases.
* Failure scenarios.
* Validation.
* Authentication and authorization when affected.
* Security-sensitive functionality.
* Important integrations.

## Backend

Use pytest according to repository conventions.

Mock external services and APIs unless a real integration test is explicitly intended.

Avoid tests that depend on the public internet.

## Frontend

Follow the repository's existing test framework.

Prefer testing user-visible behavior over internal implementation details.

Test loading and failure states when the changed feature requires them.

## Do Not Require Tests For

Do not require additional tests for:

* Formatting-only changes.
* Documentation-only changes.
* Configuration changes with no runtime behavior.
* Trivial changes already adequately covered by existing tests.
