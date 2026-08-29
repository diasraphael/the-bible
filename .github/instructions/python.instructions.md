---

## applyTo: "**/*.py"

# Python Backend Instructions

The backend uses Python 3.11+.

Follow existing repository architecture and conventions.

## Type Safety

For new and modified code:

* Use meaningful type hints for function and method parameters and return values.
* Ensure types accurately represent nullable or optional values.
* Avoid overly broad types such as `Any` when a useful type can reasonably be expressed.
* Do not add redundant annotations to obvious local variables solely for verbosity.

## Input Validation

Check for:

* Missing validation of untrusted input.
* Invalid assumptions about external data.
* Unsafe type conversions.
* Missing validation of required values.
* Incorrect handling of nullable data.

Use framework-supported validation mechanisms where appropriate.

## Exception Handling

Check for:

* Bare `except:` blocks.
* Exceptions silently ignored.
* Exception handling that hides genuine failures.
* Sensitive implementation details exposed to API clients.
* Expected exceptions handled too broadly.

Log meaningful failures according to repository conventions.

## Database Access

Check for:

* N+1 query problems.
* Repeated unnecessary queries.
* Incorrect ORM usage.
* Missing transactions where atomicity is required.
* Race conditions affecting data integrity.
* Incorrect pagination.
* Unnecessary loading of large datasets.

Only flag performance problems likely to have meaningful impact.

## API Behavior

Check for:

* Correct validation.
* Correct authentication and authorization.
* Appropriate HTTP status codes.
* Consistent response formats.
* Safe error responses.
* Backwards compatibility where existing clients may be affected.

## Async and Concurrency

Where applicable, check for:

* Blocking operations inside async functions.
* Missing awaits.
* Race conditions.
* Unsafe shared state.
* Incorrect lifecycle handling of background tasks.
* Improper database or HTTP client usage in async contexts.

## External Services

When external APIs or services are involved:

* Validate untrusted responses where appropriate.
* Handle timeouts and failures safely.
* Consider retries carefully.
* Avoid retry behavior that can duplicate unsafe operations.
* Do not expose credentials or sensitive data in logs.

## Testing

Changed backend behavior should have appropriate tests.

Use pytest according to repository conventions.

Pay particular attention to tests for:

* New behavior.
* Important edge cases.
* Validation failures.
* Authentication and authorization.
* Error handling.
* Database behavior.
* External service failures.

Mock external services and APIs unless real integration testing is explicitly required.
