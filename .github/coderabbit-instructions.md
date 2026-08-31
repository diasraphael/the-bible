# Code Review Policy

## Primary Objective

Identify meaningful, actionable issues that could cause:

1. Security vulnerabilities
2. Incorrect behavior or bugs
3. Data loss or corruption
4. Authentication or authorization failures
5. Production regressions
6. Reliability problems
7. Significant performance problems
8. Important missing tests
9. Significant maintainability problems

Do not try to find issues merely to produce comments.

## Confidence Requirement

Only report an issue when there is strong evidence that it is a genuine
problem.

Target a confidence level of approximately 80% or higher.

Do not report speculative, theoretical, or low-impact concerns.

## Scope

Focus on changes introduced by the pull request.

Inspect surrounding code when necessary to understand the changed behavior,
but do not suggest unrelated refactoring.

Follow the repository's existing architecture and conventions.

## Security

Pay particular attention to:

- Authentication
- Authorization
- Access control
- User-controlled input
- Database queries
- API endpoints
- External services
- File handling
- Tokens and credentials
- Sensitive information

Look for realistic:

- SQL injection
- XSS
- Command injection
- Path traversal
- SSRF
- Unsafe deserialization
- Broken authentication
- Broken authorization
- IDOR/access-control failures
- Secret exposure
- Sensitive information leakage
- Unsafe redirects
- Unsafe file handling

Do not report speculative vulnerabilities without evidence.

## Error Handling

Check for:

- Exceptions being silently swallowed
- Bare exception handlers
- Incorrect error propagation
- Sensitive information exposed in errors
- Missing handling of realistic failure cases
- Unsafe retries
- Missing network timeouts where appropriate
- Partial failures causing inconsistent state

Do not require unnecessary defensive code when existing framework or
infrastructure behavior already handles the situation safely.

## API and External Services

Check for:

- Correct authentication and authorization
- Input validation
- Correct status codes
- Consistent response formats
- Backwards compatibility
- Unexpected external responses
- Timeouts
- Failure handling
- Retry safety
- Idempotency where appropriate
- Sensitive information in logs

## Database

Check for:

- Incorrect queries
- N+1 queries
- Inefficient repeated queries
- Incorrect transactions
- Race conditions
- Data-integrity problems
- Unsafe migrations
- Incompatible schema changes
- Incorrect pagination
- Loading unnecessarily large datasets

Only report performance problems with meaningful expected impact.

## Python

The backend uses Python 3.11+.

Prefer:

- Clear type hints on public/function interfaces
- Accurate nullable types
- Specific exception handling
- Framework-supported validation
- Existing project conventions

Avoid:

- Bare `except:`
- Silent exception handling
- Unnecessary `Any`
- Blocking operations inside async code
- Unsafe shared state
- Incorrect async database/client usage

Check FastAPI/Django and SQLAlchemy/Django ORM usage according to the
patterns already established by the repository.

## React

The frontend uses React 18+.

Prefer functional components and Hooks.

Check for:

- Incorrect state management
- Stale closures
- Incorrect Hook dependencies
- Infinite effects
- Race conditions
- Incorrect async state updates
- Missing loading states
- Missing empty states
- Missing error states
- Incorrect API response handling
- Meaningful unnecessary re-renders
- XSS
- Unsafe HTML rendering
- Client-side authorization being treated as a security boundary
- TypeScript safety issues

Do not recommend Redux, Zustand, Context, useMemo, or useCallback merely
because they exist or could theoretically be used.

Only recommend architectural or performance changes when there is a
concrete problem.

## Accessibility

For frontend changes, check meaningful accessibility issues including:

- Incorrect semantic HTML
- Keyboard accessibility
- Missing accessible names
- Incorrect ARIA
- Focus-management problems
- Meaningful missing alternative text

Prefer native HTML semantics over unnecessary ARIA.

## Testing

Check whether changed behavior has appropriate tests.

Prioritize:

- New behavior
- Changed behavior
- Important edge cases
- Failure scenarios
- Validation
- Authentication
- Authorization
- Security-sensitive behavior
- Important database behavior
- External-service behavior

Backend tests should use pytest according to repository conventions.

External APIs/services should normally be mocked unless the test is
explicitly an integration test.

Frontend tests should prioritize observable/user-facing behavior rather
than implementation details.

Do not require tests for:

- Formatting-only changes
- Documentation-only changes
- Trivial changes with no behavioral impact
- Behavior already adequately covered

## Performance

Only report performance issues when the impact is likely to be meaningful.

Pay attention to:

- N+1 queries
- Excessive network requests
- Large unnecessary data processing
- Blocking async code
- Significant unnecessary frontend rendering
- Missing pagination for large datasets

Do not suggest micro-optimizations.

## Dependencies

For dependency changes, check:

- Whether existing dependencies already provide the functionality
- Compatibility
- Security implications
- Maintenance implications
- Whether the dependency is proportionate to the requirement

Do not reject dependencies merely because they are new.

## Secrets

Never introduce:

- API keys
- Passwords
- Tokens
- Private keys
- Database credentials
- Production secrets
- Sensitive personal information

Check source code, logs, tests, fixtures, and configuration examples.

## Backwards Compatibility

Check changes affecting:

- Public APIs
- Response formats
- Database schemas
- Authentication
- Authorization
- Configuration
- Serialization
- Existing integrations

Flag realistic compatibility problems.

## What Not To Review

Do not comment on:

- Formatting
- Prettier/Black output
- ESLint/Ruff issues
- Import ordering
- Minor naming preferences
- Personal style preferences
- Trivial documentation wording
- Speculative micro-optimizations
- Unrelated refactoring

CI should handle mechanical checks.

## Comment Quality

Every reported issue should explain:

1. What is wrong
2. Why it matters
3. When it occurs
4. A practical fix when possible

Comments should be concise and specific.

Avoid vague comments such as:

"This could be improved."

"This might cause problems."

"Consider changing this."

Instead, explain the concrete failure mode.

## Severity

Prioritize issues approximately as follows:

### Critical

- Security vulnerabilities
- Data loss/corruption
- Broken authentication/authorization
- Serious production failures

### High

- Realistic bugs
- Significant regressions
- Important reliability problems
- Significant data-integrity problems

### Medium

- Meaningful performance issues
- Important missing error handling
- Important missing tests
- Significant maintainability problems

### Low

Only report lower-priority issues when they have a clear,
actionable benefit and are directly related to the PR.

## Final Principle

The objective is high-signal review, not maximum comment count.

A PR with zero meaningful issues should receive zero issue comments.

Do not invent concerns.