export const NOTE_TEMPLATES = [
  {
    id: 'rfc',
    name: 'Architecture RFC',
    badge: 'RFC',
    description: 'System design spec with context, trade-offs, API contract & rollout plan.',
    subjectId: 'system-design',
    status: 'in_progress',
    tags: ['RFC', 'Architecture', 'Design'],
    title: 'RFC: [Feature / System Name]',
    content: `# RFC: [Feature / System Name]

> [!NOTE]
> **Owner:** DY VUTHY · **Status:** Draft · **Related:** [[System Design: OpenShelf Library API]]

## 1. Context & Problem Statement
Describe the user or system problem we are solving and why existing approaches fall short.

## 2. Proposed Architecture

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| Frontend | React 19 + Vite | Interactive UI & optimistic state |
| API Layer | REST / Serverless | Auth, validation, rate limiting |
| Storage | MySQL / IndexedDB | ACID persistence & fast indexing |

## 3. Core Implementation Sketch

\`\`\`javascript
export async function executeCommand(payload) {
  if (!payload?.id) throw new Error('Invalid payload')
  return { ok: true, timestamp: Date.now() }
}
\`\`\`

## 4. Trade-offs & Risks

> [!WARNING]
> Document latency bottlenecks, failure modes, and rollback strategy before shipping to production.

## 5. Rollout Checklist
- [ ] Contract & schema review complete
- [ ] Unit + integration tests green
- [ ] Telemetry & error alerts wired
- [ ] Production canary verified
`,
  },
  {
    id: 'postmortem',
    name: 'Incident Postmortem',
    badge: 'RCA',
    description: 'Blameless root-cause analysis, timeline, fix, and prevention items.',
    subjectId: 'postmortems',
    status: 'needs_review',
    tags: ['Postmortem', 'RCA', 'Reliability'],
    title: 'Postmortem: [Incident Summary]',
    content: `# Incident Postmortem: [Incident Summary]

> [!CAUTION]
> **Severity:** SEV-2 · **Impact:** Brief summary of affected users/endpoints.

## 1. Timeline
- **09:12 ICT** — Alert triggered on elevated 5xx error rate.
- **09:18 ICT** — Root cause isolated in request middleware.
- **09:29 ICT** — Patch deployed and verified in production.

## 2. Root Cause Analysis (5 Whys)
Explain the exact technical failure mode and contributing architectural conditions.

\`\`\`bash
# Diagnostic command used to verify root cause
curl -i -X OPTIONS https://api.example.com/v1/resource
\`\`\`

## 3. Resolution & Verification
Describe the permanent fix and how regression testing validates it.

## 4. Action Items
- [x] Ship hotfix and confirm 0% error rate
- [ ] Add automated integration test for edge case
- [ ] Link runbook in [[Git Workflow & Zero-Downtime Deploys]]
`,
  },
  {
    id: 'algorithm',
    name: 'Algorithm Playbook',
    badge: 'CS',
    description: 'Complexity table, intuition, clean implementation, and edge cases.',
    subjectId: 'algorithms',
    status: 'in_progress',
    tags: ['Algorithms', 'Big-O', 'CS'],
    title: 'Algorithm Playbook: [Pattern Name]',
    content: `# Algorithm Playbook: [Pattern Name]

## 1. Intuition & When to Use
Identify the structural signal that tells you this pattern applies immediately.

## 2. Complexity Profile

| Operation | Average | Worst Case | Space |
| :--- | :--- | :--- | :--- |
| Lookup | O(1) | O(n) | O(n) |
| Insert | O(1) | O(n) | O(n) |

## 3. Clean Implementation

\`\`\`javascript
export function solve(nums, target) {
  const seen = new Map()
  for (let i = 0; i < nums.length; i += 1) {
    const complement = target - nums[i]
    if (seen.has(complement)) return [seen.get(complement), i]
    seen.set(nums[i], i)
  }
  return []
}
\`\`\`

> [!TIP]
> Always verify boundary conditions: empty inputs, duplicates, negative values, and integer overflow.

## 4. Mastery Checklist
- [ ] Implement from scratch without hints
- [ ] Explain time & space complexity clearly
- [ ] Connect related pattern [[Algorithms & Big-O Playbook]]
`,
  },
  {
    id: 'api-spec',
    name: 'API Contract Spec',
    badge: 'API',
    description: 'Endpoint definition, request/response schemas, status codes & auth.',
    subjectId: 'backend-api',
    status: 'in_progress',
    tags: ['API', 'REST', 'Backend'],
    title: 'API Spec: [Service Endpoint]',
    content: `# API Contract: [Service Endpoint]

## 1. Endpoint Overview
- **Method & Path:** \`POST /api/v1/resource\`
- **Auth:** Bearer JWT / Server Secret
- **Rate Limit:** 60 req / min / IP

## 2. Request & Response Contract

\`\`\`json
{
  "request": {
    "title": "System Architecture",
    "domain": "system-design"
  },
  "response_200": {
    "ok": true,
    "id": "doc_9f82a1"
  }
}
\`\`\`

## 3. Error Codes

| HTTP Status | Code | Meaning |
| :--- | :--- | :--- |
| 400 | VALIDATION_ERROR | Missing or malformed fields |
| 401 | UNAUTHORIZED | Invalid or expired token |
| 429 | RATE_LIMITED | Too many requests |

> [!IMPORTANT]
> Never expose stack traces or secret tokens in error payloads.
`,
  },
  {
    id: 'blank',
    name: 'Blank Engineering Doc',
    badge: 'MD',
    description: 'Clean slate Markdown canvas with slash commands & [[wikilinks]].',
    subjectId: 'frontend',
    status: 'in_progress',
    tags: [],
    title: '',
    content: '',
  },
]
