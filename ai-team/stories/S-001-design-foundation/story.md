Status: Ready
Priority: high
Risk: low
Type: design

# S-001: Design foundation (theme, tokens, base layout)

As a learner, I want a consistent, accessible look and feel, so that the app feels trustworthy and easy to use on any device.

## Acceptance Criteria
- Given the app loads, When on mobile or desktop, Then a base layout with navigation renders without layout breakage.
- Given a theme token set, When components use tokens, Then colors/spacing/typography are consistent.
- Given an accessibility scan, When run on the base layout, Then no serious or critical violations.

## Notes
- Depends on ui-designer choosing a visual direction (decision brief).
- No other UI story starts before this is Done.
