Status: Ready
Priority: high
Risk: high
Type: feature

# S-002: User can sign up and log in

As a learner, I want to create an account and log in, so that my progress is saved and private.

## Acceptance Criteria
- Given a new email, When I sign up, Then an account is created and I am logged in.
- Given valid credentials, When I log in, Then I reach my dashboard.
- Given invalid credentials, When I log in, Then I see an error and no session is created.
- Given I am logged in, When I log out, Then my session ends.

## Decision rationale (PO, on stakeholder's "decide for me")
- Auth method: email + password with secure hashing (🔴 recorded; stakeholder may switch to magic link/SSO later).
- Personal data stored: email + progress (🔴; depends on UNKNOWN guardrail).
