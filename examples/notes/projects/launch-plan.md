<!-- tags: planning -->
# Launch plan

- [x] Write the announcement
- [x] Record the demo
- [ ] Publish the release
- [ ] Answer the first issues

```mermaid
gantt
  title Release 1.0
  dateFormat YYYY-MM-DD
  excludes weekends
  section Build
    Feature freeze      :done, freeze, 2026-01-05, 3d
    Bug bash            :active, bash, after freeze, 4d
  section Ship
    Release candidate   :rc, after bash, 2d
    Launch              :milestone, after rc, 0d
```

```mermaid
kanban
  todo[To do]
    t1[Release notes]
    t2[Update the screenshots]
  doing[In progress]
    t3[Fix the search highlight]
  done[Done]
    t4[Docker image]
```

```mermaid
timeline
  title How we got here
  Spring : First prototype
  Summer : Sketches and slideshows
  Autumn : Search and groups
  Winter : Version 1.0
```
