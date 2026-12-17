# Trace one pull request review

The GitHub webhook route verifies the event signature and queues a review. The worker loads the pull request through its installation, checks the queued head revision, reads the diff, and sends it to the review provider.

The worker checks both head and base revisions again after fetching the diff and before posting. Head changes replace the code under review. Base changes can change the diff even when the head remains the same. Keeping those checks near the operations they protect makes the intended behavior easier to review.

## Source files

- [GitHub webhook route](../src/app/api/webhooks/github/route.ts)
- [Worker review flow](../worker/review.ts)
- [GitHub installation and review client](../src/lib/github.ts)
