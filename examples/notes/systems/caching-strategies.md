<!-- tags: system-design, caching -->
# Caching strategies

> A cache trades **freshness** for **latency**. Pick the strategy by who writes and how stale a read may be.

| Strategy | Writes go to | Reads | Risk |
|---|---|---|---|
| Cache-aside | the database; the cache entry is dropped | miss → load → fill | a burst of misses after a deploy |
| Write-through | cache and database together | always warm | slower writes |
| Write-back | the cache; the database later | always warm | data loss if the cache dies |

```sketch
{
  "title": "Cache-aside in front of PostgreSQL",
  "nodes": [
    { "id": "user", "label": "Browser", "kind": "browser" },
    { "id": "api", "label": "API\n3 replicas", "kind": "service" },
    { "id": "redis", "label": "Redis cluster", "kind": "redis" },
    { "id": "db", "label": "PostgreSQL", "kind": "postgres" }
  ],
  "edges": [
    { "from": "user", "to": "api", "label": "GET /product/42" },
    { "from": "api", "to": "redis", "label": "1. look up" },
    { "from": "api", "to": "db", "label": "2. on a miss", "dashed": true }
  ]
}
```

## A read, step by step

```mermaid
sequenceDiagram
  autonumber
  participant A as API
  participant C as Redis
  participant D as PostgreSQL
  A->>C: GET product:42
  alt hit
    C-->>A: cached JSON
  else miss
    C-->>A: nil
    A->>D: SELECT * FROM product WHERE id = 42
    D-->>A: row
    A->>C: SET product:42 (TTL 300 s)
  end
```

## Where the time goes

```mermaid
pie showData
  title Median read latency (ms)
  "Network" : 4
  "Cache lookup" : 1
  "Serialization" : 2
```

**Watch out:** set a TTL on every key; add jitter to TTLs so keys written together don't expire together.
