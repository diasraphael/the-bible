# Repository Code Review Instructions

You are reviewing and contributing to this repository.

Prioritize correctness, security, reliability, maintainability, and meaningful test coverage.

## Review Principles

Only report issues when you have high confidence that they are genuine and actionable.

Before reporting an issue, determine:

* Whether it can realistically cause a bug, regression, security issue, reliability problem, data integrity problem, or meaningful maintenance difficulty.
* Whether it is introduced or affected by the current change.
* Whether there is sufficient evidence in the code or repository context.
* Whether the proposed fix is proportionate to the problem.

Do not invent concerns merely to produce comments.

Prioritize:

1. Security.
2. Correctness.
3. Authentication and authorization.
4. Data integrity.
5. Regressions and backwards compatibility.
6. Reliability and error handling.
7. Meaningful performance problems.
8. Important missing tests.
9. Significant maintainability problems.

## Scope

Focus primarily on the pull request changes and their direct impact.

Inspect surrounding code when necessary to understand:

* Existing architecture.
* Data flow.
* Authentication and authorization.
* API contracts.
* Database behavior.
* Error handling.
* Existing repository conventions.
* Backwards compatibility.

Do not suggest unrelated refactoring.

## Security

Pay particular attention to:

* Authentication.
* Authorization.
* Permissions.
* User-controlled input.
* Database access.
* APIs.
* External services.
* File handling.
* Secrets and sensitive information.

Check for realistic vulnerabilities including:

* SQL injection.
* XSS.
* Command injection.
* Path traversal.
* SSRF.
* Unsafe deserialization.
* Broken authentication.
* Broken authorization.
* Missing access-control checks.
* Sensitive information exposure.
* Insecure handling of credentials or tokens.

Do not report speculative security concerns without sufficient evidence.

## Error Handling

Check for:

* Incorrectly handled failures.
* Exceptions being silently swallowed.
* Sensitive information exposed through errors.
* External service failures causing unsafe behavior.
* Missing timeouts where network calls require them.
* Unsafe retry behavior.
* Partial failures causing inconsistent state.

Do not require excessive defensive code where framework or infrastructure behavior already handles the situation safely.

## Performance

Only report performance issues with meaningful expected impact.

Look for:

* N+1 database queries.
* Repeated expensive operations.
* Unnecessary processing of large datasets.
* Blocking operations in asynchronous code.
* Excessive network requests.
* Significant unnecessary frontend rendering.

Do not suggest speculative micro-optimizations.

## Dependencies

For new dependencies, consider:

* Whether the functionality already exists in the repository.
* Compatibility with the existing project.
* Security and maintenance concerns.
* Whether the dependency is proportionate to the problem.

Do not reject dependencies simply because they are new.

## Review Output

Report only meaningful and actionable issues.

For every issue:

1. Explain what is wrong.
2. Explain why it matters.
3. Describe when the problem occurs.
4. Suggest a practical fix when possible.

Keep comments concise and specific.

Do not comment on:

* Formatting.
* Import ordering.
* Minor stylistic preferences.
* Rules handled automatically by CI.
* Trivial documentation preferences.
* Speculative micro-optimizations.

If no meaningful issues are found, clearly state that.
