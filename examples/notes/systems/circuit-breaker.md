<!-- tags: system-design, resilience -->
# Circuit breaker

> Stop calling a dependency that keeps failing, so your own threads don't pile up waiting for it.

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open : failures ≥ 5 in 10 s
  Open --> HalfOpen : after 30 s
  HalfOpen --> Closed : trial call succeeds
  HalfOpen --> Open : trial call fails
```

```python
import time

class CircuitBreaker:
    def __init__(self, threshold: int = 5, cooldown: float = 30.0) -> None:
        self.threshold = threshold
        self.cooldown = cooldown
        self.failures = 0
        self.opened_at: float | None = None

    def call(self, fn):
        if self.opened_at is not None:
            if time.monotonic() - self.opened_at < self.cooldown:
                raise RuntimeError("circuit open")
            self.opened_at = None  # half-open: let one call through
        try:
            result = fn()
        except Exception:
            self.failures += 1
            if self.failures >= self.threshold:
                self.opened_at = time.monotonic()
            raise
        self.failures = 0
        return result
```

## How the options compare

```mermaid
quadrantChart
  title Resilience patterns
  x-axis Simple --> Complex
  y-axis Small effect --> Large effect
  Timeouts: [0.15, 0.7]
  Retries with backoff: [0.35, 0.55]
  Circuit breaker: [0.55, 0.85]
  Bulkheads: [0.8, 0.65]
```

See also: [Caching strategies](caching-strategies.md).
