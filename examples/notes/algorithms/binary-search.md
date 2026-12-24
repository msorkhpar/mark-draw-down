<!-- tags: algorithms -->
# Binary search

> Halve a sorted range until the answer is found: $O(\log n)$ steps instead of $O(n)$.

**Trick:** keep `lo` and `hi` so the answer is always inside `[lo, hi]`; stop when they cross.

```slides
![Looking for 23: the middle of the whole array holds 16](/pictures/algorithms/binary-search/steps-1.png)
![23 > 16, so keep the right half: the middle now holds 56](/pictures/algorithms/binary-search/steps-2.png)
![23 < 56, so keep indexes 5 to 6: the middle holds 23](/pictures/algorithms/binary-search/steps-3.png)
Found 23 at index 5 after three comparisons, out of 10 items
```

```java
static int search(int[] a, int target) {
    int lo = 0;
    int hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) {
            return mid;
        }
        if (a[mid] < target) {
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    return -1;
}
```

## Why it matters

```mermaid
xychart-beta
  title "Comparisons for n items"
  x-axis [10, 100, 1000, 10000, 100000]
  y-axis "comparisons" 0 --> 100
  line [4, 7, 10, 14, 17]
  bar [10, 100, 100, 100, 100]
```

Line: binary search, $\lceil \log_2 n \rceil$. Bars: a linear scan (capped at 100 to fit).

**Watch out:** `(lo + hi) / 2` overflows for huge arrays in Java; write `lo + (hi - lo) / 2`.
