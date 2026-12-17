# Verify that stale reviews are skipped

For the code path behind this check, see the [walkthrough](review-revisions.md).

1. Install dependencies as described in the README and run `npm run test:worker`.
2. Read the mocked worker cases for a revision change during diff loading and for a new push during the provider response.
3. Compare what each case allows the worker to do before it notices the change. In particular, check which calls are expected to stop and which were already made.

## Expected result

A stale job should be skipped. The tests distinguish a change detected before the provider call from one detected after the provider has returned. This suite uses mocks for the revision changes.

## References

- [Worker regression tests](../tests/review.test.cjs)
