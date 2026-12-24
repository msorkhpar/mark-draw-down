<!-- tags: math, probability -->
# Bayes' theorem

> Update a belief with evidence: the posterior is the prior times how well the evidence fits.

$$
P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}
$$

**Example:** a test is 99% sensitive and 95% specific; 1% of people have the condition.

$$
P(\text{sick} \mid +) = \frac{0.99 \times 0.01}{0.99 \times 0.01 + 0.05 \times 0.99} \approx 0.167
$$

So a positive result means about a **17%** chance, not 99%. The prior matters.

```mermaid
sankey-beta
People tested,Sick,100
People tested,Healthy,9900
Sick,Positive,99
Sick,Negative,1
Healthy,Positive,495
Healthy,Negative,9405
```

Out of 594 positives, only 99 are sick.
