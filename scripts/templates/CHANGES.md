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
| Analysis | Impact on requirements, design, API, security, and risks is mapped | List of affected documents and areas |
| Draft | Documents are written and frozen as a candidate version | New version, changelog, and summary |
| Review | Owner decides whether the change proceeds; full execution plan and details may already be recorded | Document links, execution details, and approval status |
| Approved | Owner accepts the change and its plan | Date, approver, and decision note |
| Rejected | Owner stops the change with a recorded reason | Date, approver, and rejection reason |
| Implementation | Code and follow-up edits start after approval | Commit or working tree and file list |
| Verification | Gates, tests, and QA evidence are collected | Command and short result |
| Release | Versions are frozen and announced | Frozen release and changelog |

## 3. CR-001 Short Change Title

One top-level `## N. CR-NNN` heading per CR keeps the folder index at one row per CR.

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
| Review | Waiting | - | Owner approval is pending; execution plan may be complete but not run |
| Approved | Not started | - | - |
| Rejected | Not applicable | - | Filled only when owner rejects with a reason |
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

### 3.4 Impact Analysis

| Area | Location | Impact | Status |
|---|---|---|---|
| Requirements | BRS and SRS | Rules, flows, and identifiers added or changed | Done |
| API and OpenAPI | API doc and specification | Endpoints, fields, errors, and versions affected | Pending or Done |
| Security | Security standard | Authorization, audit, CSRF, and data exposure impact | Pending or Done |
| Code and UI | Backend and frontend files | Handlers, storage, cache, worker, and screens affected | Pending or Done |
| Data and migration | Database keys and backfill | Existing data, fallback, and compatibility impact | Pending or Done |

### 3.5 Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Risk statement | What fails if the risk happens | Control or test that prevents it |

### 3.6 Alternatives Considered

| Alternative | Reason not chosen |
|---|---|
| Other design or rollout option | Why it loses to the selected approach |

### 3.7 Implementation Plan and Acceptance Criteria

1. First step after approval, with the document or code area it touches; list full execution details while still in Review.
2. Second step, and so on through verification.

| Criterion | Acceptance condition | Evidence requested |
|---|---|---|
| K-1 | Observable condition that proves the change works | Test, screenshot, or command output |

### 3.8 Rollback

- How to disable or revert the change without destroying data.
- Which data, logs, and frozen releases stay after rollback.

### 3.9 Decisions and Approval

| Decision | Date | Approver | Status | Note |
|---|---|---|---|---|
| Scope approved or rejected | YYYY-MM-DD | Owner role | Pending | Decision and reason |

### 3.10 Verification

| Command | Result | Date |
|---|---|---|
| `node scripts/docguard.mjs` | PASS | YYYY-MM-DD |
| `node scripts/docindex.mjs --check` | PASS | YYYY-MM-DD |
| `node scripts/rules-check.mjs` | PASS | YYYY-MM-DD |

### 3.11 Change History

| Version | Date | Change |
|---|---|---|
| v1.0 | YYYY-MM-DD | CR created with status Review |
