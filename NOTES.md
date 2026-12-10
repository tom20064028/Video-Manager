# Build notes

Early browser verification attempts found an incorrect Chromium module path, an asynchronous watched-checkbox state change, and a readiness probe that could run during page navigation. The next steps were to use the installed module entry point, update the flags optimistically with a rollback on failure, and make browser readiness checks wait for the destination elements. See ACCEPTANCE.md for the final run.

The first production build exposed an inferred SQLite aggregate type that omitted the named stats fields. The stats function now returns those fields explicitly as numbers.
