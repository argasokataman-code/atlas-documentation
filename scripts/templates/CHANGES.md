# CHANGE REQUEST LOG v1.0

| Field | Value |
|---|---|
| Date | YYYY-MM-DD |
| Status | Draft |
| Owner | Product Owner |
| Author | (fill in) |
| Classification | INTERNAL |

Scope: register of documented change requests and their lifecycle.
Status: replace this line with the current review or release state.

## 1. Register

| ID | Date | Title | Requester | Status | Active Stage | Documents |
|---|---|---|---|---|---|---|
| CR-001 | YYYY-MM-DD | Short change title | Requester role | Review | Draft | BRS v1.0, SRS v1.0 |

## 2. Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Request
  Request --> Analysis
  Analysis --> Draft
  Draft --> Review
  Review --> Approved: owner approves
  Review --> Rejected: owner rejects
  Approved --> Implementation
  Implementation --> Verification
  Verification --> Implementation: fix
  Verification --> Release
  Release --> [*]
```

| Stage | Meaning | Required Evidence |
|---|---|---|
| Request | Requester records the problem, date, and initial scope | Register row and summary |
| Analysis | Impact on requirements, design, API, security, and risks is mapped | List of affected documents |
| Draft | Documents are written and frozen as a candidate version | New version, changelog, and summary |
| Review | Owner decides whether the change proceeds | Document links and approval status |
| Approved | Owner accepts the change and its plan | Date, approver, and decision note |
| Rejected | Owner stops the change with a recorded reason | Date, approver, and rejection reason |
| Implementation | Code and follow-up edits start after approval | Commit or working tree and file list |
| Verification | Gates, tests, and QA evidence are collected | Command and short result |
| Release | Versions are frozen and announced | Frozen release and changelog |

## 3. CR-001 Short Change Title

### 3.1 Summary

- Request date: YYYY-MM-DD.
- Requester: role that asked for the change.
- Problem: what cannot be done today and why it matters.
- Requested outcome: what must work after the change.
- Out of scope: work that this CR does not authorize.

### 3.2 Lifecycle

| Stage | Status | Date | Evidence |
|---|---|---|---|
| Request | Done | YYYY-MM-DD | Source instruction or ticket |
| Analysis | Done | YYYY-MM-DD | Affected documents and rules |
| Draft | Done | YYYY-MM-DD | Candidate versions and changelog |
| Review | Waiting | - | Owner approval is pending |
| Approved | Not started | - | - |
| Implementation | Not started | - | - |
| Verification | Not started | - | - |
| Release | Not started | - | - |

### 3.3 Affected Documents and Versions

| Artifact | Before | After | Location | Status |
|---|---|---|---|---|
| BRS | v1.0 | v1.1 | `docs/brs/BRS.md` | Done |
| SRS | v1.0 | v1.1 | `docs/srs/SRS.md` | Done |
| Frozen BRS | v1.0 | v1.1 | `docs/releases/BRS/` | Done |
| Frozen SRS | v1.0 | v1.1 | `docs/releases/SRS/` | Done |

### 3.4 Decisions and Approval

- Decision YYYY-MM-DD: record the owner decision and its scope.
- Current approval state: record whether implementation may start.
- Link the rule sections that hold the detailed business decisions.

### 3.5 Verification

| Command | Result | Date |
|---|---|---|
| `node scripts/docguard.mjs` | PASS | YYYY-MM-DD |
| `node scripts/docindex.mjs --check` | PASS | YYYY-MM-DD |
| `node scripts/rules-check.mjs` | PASS | YYYY-MM-DD |
