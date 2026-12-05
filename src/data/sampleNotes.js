const daysAgo = (n, hours = 0) =>
  new Date(Date.now() - n * 86400000 - hours * 3600000).toISOString()

export const sampleNotes = [
  {
    id: 'note-react-arch',
    title: 'React 19 Architecture & State Patterns',
    subjectId: 'frontend',
    category: 'Frontend & UI',
    status: 'mastered',
    tags: ['React', 'Architecture', 'State', 'Hooks'],
    isFavorite: true,
    isPinned: true,
    createdAt: daysAgo(18),
    updatedAt: daysAgo(0, 2),
    readingTime: 5,
    excerpt:
      'Staff-level React 19 component architecture, derived state discipline, render-cost isolation, and clean separation between UI shells and domain state.',
    content: `# React 19 Architecture & State Patterns

គោលការណ៍រចនាស្ថាបត្យកម្ម **React 19** កម្រិត Production ដើម្បីឱ្យកម្មវិធីដើរលឿន ងាយស្រួលពង្រីក (Scalable) និងគ្មានបញ្ហា re-render ឥតប្រយោជន៍។

> [!TIP]
> **Core Principle:** Derive everything you can during render. Only store minimal canonical source-of-truth state and keep high-frequency animation coordinates inside \`useRef\` rather than \`useState\`.

## 1. Component Boundaries & Ownership

Split every feature into three predictable layers:
1. **Pure Domain Modules (\`src/utils/\`)** — deterministic parsers, search rankers, graph math (zero React imports, trivially unit-testable).
2. **State & Persistence Providers (\`src/context/\`)** — owns normalized entities, optimistic mutations, and storage sync.
3. **Presentational Surfaces (\`src/components/\`)** — crisp, stateless UI views receiving explicit props.

Connected specs: [[Web Performance & 60fps Canvas Engineering]] · [[System Design: OpenShelf Library API]]

## 2. Preventing Unnecessary Re-Renders

\`\`\`jsx
import { useEffect, useRef } from 'react'

// Store 60fps pointer/scroll physics in refs, never React state
export function useSpringTracker(targetRef) {
  const stateRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 })

  useEffect(() => {
    let rafId = 0
    const tick = () => {
      const s = stateRef.current
      s.x += (s.tx - s.x) * 0.14
      s.y += (s.ty - s.y) * 0.14
      if (targetRef.current) {
        targetRef.current.style.setProperty('--x', \`\${s.x.toFixed(1)}px\`)
        targetRef.current.style.setProperty('--y', \`\${s.y.toFixed(1)}px\`)
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [targetRef])

  return stateRef
}
\`\`\`

## 3. State Selection Matrix

| State Type | Best Tool | Example |
| :--- | :--- | :--- |
| Canonical app entities | Context + Reducer / Store | Wiki notes, domains, settings |
| URL-shareable filters | \`useSearchParams\` | \`?subject=frontend&status=mastered\` |
| Ephemeral UI state | Local \`useState\` | Modal open, active editor tab |
| 60fps animation physics | \`useRef\` + \`rAF\` | Graph node coordinates, cursor lens |

> [!WARNING]
> Avoid copying props into \`useState\` or calling \`setState\` inside high-frequency \`scroll\` / \`pointermove\` listeners — throttle telemetry updates so they only fire when visible values actually change.

## 4. Production Review Checklist
- [x] Separate pure logic from React lifecycle hooks
- [x] Memoize derived graph/search indexes with \`useMemo\`
- [x] Cancel \`requestAnimationFrame\` and disconnect observers on unmount
- [ ] Add automated visual regression checks for light & dark themes
`,
  },
  {
    id: 'note-system-openshelf',
    title: 'System Design: OpenShelf Library API',
    subjectId: 'system-design',
    category: 'System Design',
    status: 'mastered',
    tags: ['SystemDesign', 'REST', 'PHP', 'Architecture', 'RBAC'],
    isFavorite: true,
    isPinned: true,
    createdAt: daysAgo(15),
    updatedAt: daysAgo(1),
    readingTime: 6,
    excerpt:
      'Multi-tenant library network architecture supporting Public, Member, Librarian, and Admin workflows with transactional borrowing and graceful offline fallback.',
    content: `# System Design: OpenShelf Library API

ស្ថាបត្យកម្មប្រព័ន្ធបណ្ណាល័យឌីជីថល **OpenShelf** សម្រាប់គ្រប់គ្រងបណ្ណាល័យច្រើនទីតាំង (Multi-Library Network) ជាមួយ Role-Based Access Control និងការខ្ចីសៀវភៅប្រកបដោយសុវត្ថិភាពទិន្នន័យ។

> [!NOTE]
> **Architecture Links:** [[MySQL Indexing & Query Optimization]] · [[Incident Postmortem: CORS & Auth Failures]] · [[React 19 Architecture & State Patterns]]

## 1. High-Level Request Topology

\`\`\`text
[React 19 SPA] ──HTTPS/JSON──▶ [API Gateway / CORS Policy]
                                       │
                        ┌──────────────┴──────────────┐
                        ▼                             ▼
             [Auth & RBAC Guard]            [Catalog Read Cache]
             (Member / Librarian)            (ETag + Pagination)
                        │                             │
                        └──────────────┬──────────────┘
                                       ▼
                        [MySQL 8 Transactional Core]
                        (InnoDB Row Locks on Borrow)
\`\`\`

## 2. Concurrency-Safe Borrowing Transaction

When two members attempt to borrow the last physical copy simultaneously, naive \`SELECT\` then \`UPDATE\` causes a race condition. Use **pessimistic row locking (\`SELECT ... FOR UPDATE\`)** inside an ACID transaction:

\`\`\`sql
START TRANSACTION;

SELECT available_copies
FROM books
WHERE id = ? AND library_id = ?
FOR UPDATE;

-- Only proceed if available_copies > 0
UPDATE books
SET available_copies = available_copies - 1
WHERE id = ? AND available_copies > 0;

INSERT INTO borrow_requests (book_id, member_id, status, due_at)
VALUES (?, ?, 'APPROVED', DATE_ADD(NOW(), INTERVAL 14 DAY));

COMMIT;
\`\`\`

## 3. Role Capability Matrix

| Capability | Public | Member | Librarian | Admin |
| :--- | :---: | :---: | :---: | :---: |
| Browse catalog & search | ✅ | ✅ | ✅ | ✅ |
| Request book borrow | ❌ | ✅ | ✅ | ✅ |
| Approve returns & fines | ❌ | ❌ | ✅ | ✅ |
| Manage tenant libraries | ❌ | ❌ | ❌ | ✅ |

> [!IMPORTANT]
> Always return a graceful offline demo catalog fallback on static previews when the upstream API is hibernating so recruiters can still explore the complete UX.

## 4. Reliability Checklist
- [x] Enforce composite index on \`(library_id, category_id, available_copies)\`
- [x] Validate strict CORS allowlist for GitHub Pages & Vercel origins
- [ ] Add Redis read-through cache for trending books endpoint
`,
  },
  {
    id: 'note-mysql-indexing',
    title: 'MySQL Indexing & Query Optimization',
    subjectId: 'database',
    category: 'Databases',
    status: 'mastered',
    tags: ['MySQL', 'SQL', 'Indexing', 'Performance', 'B-Tree'],
    isFavorite: true,
    isPinned: false,
    createdAt: daysAgo(12),
    updatedAt: daysAgo(2),
    readingTime: 5,
    excerpt:
      'B+Tree leftmost-prefix rules, covering indexes, eliminating N+1 queries, and reading EXPLAIN ANALYZE plans on real production workloads.',
    content: `# MySQL Indexing & Query Optimization

មគ្គុទ្ទេសក៍កែលម្អល្បឿន **MySQL (InnoDB)** ពី Query ដើរយឺតរាប់វិនាទី ឱ្យធ្លាក់មកត្រឹម \`< 5ms\` ដោយប្រើ Composite B+Tree Indexes និង Covering Scans។

Related reading: [[System Design: OpenShelf Library API]] · [[Algorithms & Big-O Playbook]] · [[Java Swing + JDBC Clean DAO Layer]]

## 1. Leftmost Prefix Rule in Composite Indexes

An index on \`(department_id, status, hire_date)\` accelerates:
- \`WHERE department_id = 4\` ✅
- \`WHERE department_id = 4 AND status = 'ACTIVE'\` ✅
- \`WHERE department_id = 4 AND status = 'ACTIVE' ORDER BY hire_date DESC\` ✅
- \`WHERE status = 'ACTIVE'\` ❌ *(skips leftmost column — triggers full scan!)*

\`\`\`sql
-- Create a covering composite index for attendance reports
CREATE INDEX idx_attendance_emp_date_status
ON attendance_records (employee_id, work_date DESC, status);

-- Verify zero filesort & index-only scan
EXPLAIN ANALYZE
SELECT employee_id, work_date, status
FROM attendance_records
WHERE employee_id = 1042
  AND work_date >= '2026-01-01'
ORDER BY work_date DESC
LIMIT 30;
\`\`\`

> [!TIP]
> Put **equality predicates (\`=\`) first**, **sort/range columns (\`>\`, \`BETWEEN\`, \`ORDER BY\`) second**, and low-selectivity flags last.

## 2. Common Anti-Patterns to Eliminate

| Anti-Pattern | Why It Breaks Indexes | Fast Fix |
| :--- | :--- | :--- |
| \`WHERE YEAR(created_at) = 2026\` | Wrapping column in function disables B+Tree | \`created_at >= '2026-01-01' AND created_at < '2027-01-01'\` |
| \`LIKE '%react%'\` | Leading wildcard cannot seek index | Full-text index or trigram/inverted index |
| \`SELECT *\` on wide rows | Breaks covering index + wastes network I/O | Project only required columns |

## 3. Optimization Checklist
- [x] Audit slow queries with \`EXPLAIN ANALYZE\`
- [x] Replace N+1 loops with batched \`IN (...)\` or \`JOIN\`
- [ ] Benchmark keyset pagination vs \`OFFSET 10000\`
`,
  },
  {
    id: 'note-algorithms',
    title: 'Algorithms & Big-O Playbook',
    subjectId: 'algorithms',
    category: 'Algorithms & CS',
    status: 'needs_review',
    tags: ['Algorithms', 'DataStructure', 'Big-O', 'CS'],
    isFavorite: false,
    isPinned: true,
    createdAt: daysAgo(24),
    updatedAt: daysAgo(3),
    readingTime: 5,
    excerpt:
      'Production-oriented complexity reference covering Stacks, Queues, Hash Maps, Sliding Window, BFS/DFS graph traversal, and real-world engineering use cases.',
    content: `# Algorithms & Big-O Playbook

សៀវភៅដៃសង្ខេបរចនាសម្ព័ន្ធទិន្នន័យ (Data Structures) និងភាពស្មុគស្មាញពេលវេលា **Big-O** ដែលប្រើប្រាស់ជាក់ស្តែងក្នុងការសាងសង់ Editor, Search Engine និង Graph Traversal។

Connected docs: [[MySQL Indexing & Query Optimization]] · [[Web Performance & 60fps Canvas Engineering]]

## 1. Core Complexity Reference

| Structure / Pattern | Access | Search | Insert | Real Engineering Use |
| :--- | :---: | :---: | :---: | :--- |
| Hash Map / Set | — | \`O(1)\` | \`O(1)\` | Caching, deduplication, backlink index |
| Stack (LIFO) | \`O(1)\` | \`O(n)\` | \`O(1)\` | Editor Undo/Redo history, call stack |
| Ring-Buffer Queue (FIFO) | \`O(1)\` | \`O(n)\` | \`O(1)\` | Job queues, BFS shortest path |
| Balanced B+Tree | \`O(log n)\` | \`O(log n)\` | \`O(log n)\` | Database indexes & range scans |

## 2. O(1) Monotonic Queue & Graph BFS

\`\`\`javascript
// Shortest hop path between two connected wiki documents
export function findShortestDocPath(adjacency, startId, targetId) {
  if (startId === targetId) return [startId]
  const queue = [[startId]]
  const visited = new Set([startId])

  while (queue.length > 0) {
    const path = queue.shift()
    const current = path[path.length - 1]
    for (const neighbor of adjacency.get(current) || []) {
      if (neighbor === targetId) return [...path, neighbor]
      if (!visited.has(neighbor)) {
        visited.add(neighbor)
        queue.push([...path, neighbor])
      }
    }
  }
  return null
}
\`\`\`

> [!WARNING]
> \`Array.prototype.shift()\` is \`O(n)\` in JavaScript. For large queues (> 5,000 items), use a head-pointer index or circular ring buffer to preserve strict \`O(1)\` dequeue.

## 3. Study & Review Queue
- [x] Implement LIFO Stack & Ring-Buffer Queue
- [x] Master Hash Map two-sum & frequency-count patterns
- [ ] Practice Dijkstra weighted shortest path & Trie prefix search
`,
  },
  {
    id: 'note-web-perf',
    title: 'Web Performance & 60fps Canvas Engineering',
    subjectId: 'frontend',
    category: 'Frontend & UI',
    status: 'mastered',
    tags: ['Performance', 'Canvas', 'Three.js', '60fps', 'WebGL'],
    isFavorite: true,
    isPinned: false,
    createdAt: daysAgo(9),
    updatedAt: daysAgo(1),
    readingTime: 4,
    excerpt:
      'Eliminating main-thread stalls, avoiding Canvas shadowBlur traps, offline texture compression, and IntersectionObserver-gated WebGL loops.',
    content: `# Web Performance & 60fps Canvas Engineering

បច្ចេកទេសបង្កើនល្បឿន **60fps ឥតគាំង** សម្រាប់ Canvas 2D, Three.js WebGL និង UI Animations លើទាំង Laptop និងទូរសព្ទ។

Cross-referenced: [[React 19 Architecture & State Patterns]] · [[Algorithms & Big-O Playbook]]

## 1. Frame Budget Discipline (16.6ms)

Every single frame at 60Hz has **16.6 milliseconds** total for JavaScript, layout, paint, and GPU compositing.

> [!CAUTION]
> **Top Frame Killers in Canvas 2D:**
> 1. Calling \`ctx.shadowBlur > 0\` inside a per-frame particle loop (forces CPU Gaussian blur every frame!).
> 2. Calling \`ctx.createRadialGradient()\` 100+ times per frame instead of caching offscreen glow sprites.
> 3. Running WebGL \`requestAnimationFrame\` even when the canvas is scrolled completely off-screen.

## 2. Offscreen Sprite Caching & Visibility Gating

\`\`\`javascript
// Pause GPU work automatically when canvas leaves viewport
const observer = new IntersectionObserver(
  ([entry]) => {
    isVisible = Boolean(entry?.isIntersecting)
    if (isVisible && !rafId) {
      lastTime = performance.now()
      rafId = requestAnimationFrame(renderFrame)
    } else if (!isVisible && rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  },
  { threshold: 0.04 },
)
observer.observe(canvasElement)
\`\`\`

## 3. Measured Optimization Wins
- Pre-baking textures offline cut payload from **5.6 MB → 690 KB** (~8x faster load).
- Replacing \`ctx.shadowBlur\` with cached sprites + multi-pass strokes dropped frame time from **34ms → 3.2ms**.
- Capping \`devicePixelRatio\` at \`1.75\` preserves Retina crispness while slashing GPU fill-rate by 40%+.

## 4. Verification Checklist
- [x] Cap DPR cleanly on high-density displays
- [x] Gate every animation loop with \`IntersectionObserver\`
- [x] Dispose Three.js geometries, materials, textures & PMREM targets on unmount
`,
  },
  {
    id: 'note-postmortem-cors',
    title: 'Incident Postmortem: CORS & Auth Failures',
    subjectId: 'postmortems',
    category: 'Postmortems & RCA',
    status: 'needs_review',
    tags: ['Postmortem', 'CORS', 'Security', 'HTTP', 'Debugging'],
    isFavorite: false,
    isPinned: false,
    createdAt: daysAgo(11),
    updatedAt: daysAgo(4),
    readingTime: 4,
    excerpt:
      'Root-cause analysis of cross-origin preflight rejections between GitHub Pages frontends and Laravel/Serverless APIs, plus permanent prevention fixes.',
    content: `# Incident Postmortem: CORS & Auth Failures

ការវិភាគរកឫសគល់បញ្ហា (Root Cause Analysis) ពេល Frontend លើ GitHub Pages ហៅ API ឆ្លង Domain ហើយត្រូវ Browser ប្លុកដោយសារ **CORS Preflight**។

Related: [[System Design: OpenShelf Library API]] · [[Git Workflow & Zero-Downtime Deploys]]

## 1. Symptom Observed
Browser console logged:
\`Access to fetch at 'https://api.example.cloud/api/books' from origin 'https://dyvuthy1234l-code.github.io' has been blocked by CORS policy.\`

## 2. Root Cause (5 Whys)
1. Frontend sent \`Authorization: Bearer ...\` and \`Content-Type: application/json\`, triggering an \`OPTIONS\` preflight request.
2. Backend returned \`Access-Control-Allow-Origin: *\` **together with** \`Access-Control-Allow-Credentials: true\`, which browsers strictly reject per the Fetch specification.
3. Unhandled \`500\` exceptions bypassed the CORS middleware entirely, masking the true backend stack trace as a "CORS error" in Chrome DevTools.

## 3. Permanent Fix

\`\`\`php
// config/cors.php — Explicit origin allowlist, never wildcard with credentials
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    'allowed_origins' => [
        'https://dyvuthy1234l-code.github.io',
        'http://127.0.0.1:5173',
    ],
    'allowed_headers' => ['Content-Type', 'Authorization', 'X-Requested-With'],
    'supports_credentials' => true,
];
\`\`\`

> [!TIP]
> Always check the **Network tab status code** before assuming CORS is the root cause — a crashing \`500\` endpoint often lacks CORS headers and disguises itself as a CORS failure.

## 4. Follow-Up Tasks
- [x] Switch wildcard origin to explicit trusted origins list
- [x] Ensure global error handler attaches CORS headers to \`4xx/5xx\` responses
- [ ] Add automated \`curl -i -X OPTIONS\` smoke test in CI pipeline
`,
  },
  {
    id: 'note-java-dao',
    title: 'Java Swing + JDBC Clean DAO Layer',
    subjectId: 'backend-api',
    category: 'Backend & APIs',
    status: 'mastered',
    tags: ['Java', 'JDBC', 'Swing', 'DAO', 'Desktop'],
    isFavorite: false,
    isPinned: false,
    createdAt: daysAgo(29),
    updatedAt: daysAgo(6),
    readingTime: 4,
    excerpt:
      'Preventing SQL injection with PreparedStatements, try-with-resources connection hygiene, and keeping Event Dispatch Thread (EDT) responsive in Swing.',
    content: `# Java Swing + JDBC Clean DAO Layer

ការរៀបចំស្រទាប់ទិន្នន័យ (DAO Pattern) ក្នុងកម្មវិធី **Employee Management System (Java Swing + MySQL)** ឱ្យមានសុវត្ថិភាព គ្មាន SQL Injection និងមិនធ្វើឱ្យ UI គាំង។

See also: [[MySQL Indexing & Query Optimization]]

## 1. Safe PreparedStatement + Try-With-Resources

\`\`\`java
public List<Employee> findActiveByDepartment(int departmentId) throws SQLException {
    final String sql = """
        SELECT id, full_name, role_title, base_salary
        FROM employees
        WHERE department_id = ? AND active = 1
        ORDER BY full_name ASC
        """;

    List<Employee> results = new ArrayList<>();
    try (Connection conn = DataSourceProvider.getConnection();
         PreparedStatement stmt = conn.prepareStatement(sql)) {
        stmt.setInt(1, departmentId);
        try (ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                results.add(new Employee(
                    rs.getInt("id"),
                    rs.getString("full_name"),
                    rs.getString("role_title"),
                    rs.getBigDecimal("base_salary")
                ));
            }
        }
    }
    return results;
}
\`\`\`

> [!IMPORTANT]
> Never run JDBC queries directly on the Swing **Event Dispatch Thread (EDT)**. Wrap database calls inside \`SwingWorker<T, V>\` so tables, modals, and buttons remain butter-smooth.

## 2. Engineering Checklist
- [x] Parameterize 100% of SQL queries via \`PreparedStatement\`
- [x] Use \`BigDecimal\` (never \`double\`) for payroll salary calculations
- [x] Guarantee resource cleanup via \`try-with-resources\`
`,
  },
  {
    id: 'note-git-cicd',
    title: 'Git Workflow & Zero-Downtime Deploys',
    subjectId: 'devops',
    category: 'DevOps & Git',
    status: 'in_progress',
    tags: ['Git', 'CI/CD', 'Vercel', 'GitHubPages', 'DevOps'],
    isFavorite: false,
    isPinned: false,
    createdAt: daysAgo(6),
    updatedAt: daysAgo(0, 5),
    readingTime: 3,
    excerpt:
      'Clean feature branching, atomic commits, SPA rewrite safety for serverless APIs on Vercel, and deterministic GitHub Pages builds.',
    content: `# Git Workflow & Zero-Downtime Deploys

ស្តង់ដារគ្រប់គ្រង Git Branch, ការការពារ Secret Keys និងការ Deploy វេបសាយលើ **Vercel** និង **GitHub Pages** ដោយមិនប៉ះពាល់អ្នកប្រើប្រាស់។

Linked docs: [[Incident Postmortem: CORS & Auth Failures]] · [[React 19 Architecture & State Patterns]]

## 1. Pre-Deploy Safety Pipeline

\`\`\`bash
# Always verify lint + production bundle locally before pushing
npm run lint
npm run build

# Verify no secrets (.env.local) are staged
git status --short
\`\`\`

## 2. Vercel SPA + Serverless API Rewrite Guard

> [!WARNING]
> A naive catch-all rewrite \`/(.*) -> /index.html\` will hijack \`/api/*\` serverless functions! Always exclude \`api/\` using a negative lookahead:

\`\`\`json
{
  "rewrites": [
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
\`\`\`

## 3. Release Checklist
- [x] Keep \`.env.local\` strictly inside \`.gitignore\`
- [x] Verify \`base\` path in \`vite.config.js\` matches GitHub Pages repo slug
- [ ] Configure GitHub Actions automated lint & build gate on every PR
`,
  },
]
