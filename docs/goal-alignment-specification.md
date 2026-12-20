# H.E.L.I.X. V1.0 — Goal Alignment Engine Specification

Document version: 1.0.0 | Methodology version: 1.0.0 | Report schema version: 1.0.0

Phase V, Step 23. Sources: approved Steps 23A–23C and Step 23D.1 compatibility inspection. Computational baseline: `4100d57`. Status: design approved; implementation and executed tests pending.

## 1. Purpose and scope

Goal alignment is the degree to which intended actions contribute to defined goals, considering goal importance and expected action impact. Intention describes what matters; action describes what is being done; alignment describes expected strategic contribution. Alignment is not productivity, urgency, completion, achievement or personal worth. V1.0 is a deterministic rule-based decision-support heuristic, not machine learning or an objective psychological measure. The feedback cycle is intention → evaluation → execution → observation → adaptation.

## 2. Conceptual framework

Three levels: task-level strategic contribution (TAS), goal-level current action support (GAS), and system-level importance-weighted support (SAS). An important high-impact task may be highly aligned without being urgent. An unlinked administrative task may be necessary but is unassessed, not worthless. A high alignment score does not establish which action should be performed next.

## 3. Governing principles

Explainability; determinism; consistent normalization; modularity; robustness; human agency; non-punitive evaluation; transparent assumptions and weights; adaptability; separation of concerns. Extend `js/engine.js`, preserving Step 22. No DOM, storage, network, application-state mutation or rendering dependencies. Inputs are explicit arguments; outputs are derived, deterministic and side-effect-free.

## 4. Computational dimensions

| Dimension | Inputs | Role |
|---|---|---|
| Alignment | Goal importance, task impact, eligible linkage | Strategic support |
| Urgency | Deadline, days remaining, deadline status | Time sensitivity |
| Efficiency | Impact, effort | Expected value relative to resources |
| Prioritization | Alignment, urgency, efficiency, user priority | Subsequent action selection |
| Momentum | Completion, progress, execution history | Subsequent execution analysis |

No new user input fields are required. Priority, effort and deadline must not influence alignment. Completion determines eligibility, not score magnitude.

## 5. Mathematical notation

`I_j`: goal importance; `P_i`: task impact; both effective ratings in [1,5]. `i_j = I_j/5`, `p_i = P_i/5`. `N`: eligible active goal count; `n_j`: eligible open tasks linked to goal j; `n_open`: eligible open task count; `n_linked`: open tasks with eligible active goal linkage; `N_supported`: goals with at least one such task; `S_j = 1` if `n_j > 0`, otherwise 0. Linkage and completion are binary eligibility concepts.

## 6. Normalization methodology

Proportional normalization preserves nonzero contribution at rating 1, unlike min-max normalization. Ratings 1,2,3,4,5 map to 0.2,0.4,0.6,0.8,1. Reuse core constants `RATING_MIN=1`, `RATING_MAX=5`, `DEFAULT_RATING=3` and compatible utilities. Accept finite numbers and nonempty finite numeric strings; clamp to [1,5]; default invalid values to 3. Do not introduce integer rounding. Record coercion, clamping and defaulting; do not silently imply original inputs were valid.

| Raw input | Effective rating |
|---|---:|
| 1 / 3 / 5 | 1 / 3 / 5 |
| "4" | 4 |
| 0 / -2 | 1 |
| 8 | 5 |
| null / undefined / empty or whitespace string | 3 |
| invalid string / NaN / Infinity / true | 3 |

Objects, arrays and other unsupported rating types are defaulted under the defensive alignment policy; existing core utility behavior is not changed. Verify actual utility behavior before reuse.

## 7. Mathematical equations

1. Normalization: `x_norm = x/5`.
2. TAS: `100*i_j*p_i = 4*I_j*P_i` for eligible linked open tasks; otherwise null. Valid range 4–100. Multiplication requires both inputs to be strong; for importance 5 and impact 1, additive mean gives 60, geometric mean 44.7, multiplication 20.
3. GAS: `20*sum(P_i)/n_j` for eligible active goal with support; zero for confirmed absence of supporting open tasks; null for ineligible goal or unavailable required data. Mean avoids rewarding task quantity. Goal importance is deliberately excluded. Supported GAS range 20–100.
4. SAS: `sum(I_j*GAS_j)/sum(I_j)` across eligible active goals, including unsupported goals. Null when no eligible active goals or required collections unavailable. Importance is applied exactly once; SAS is not the mean of TAS.
5. TLR: `100*n_linked/n_open`; null when no eligible open tasks or required collections unavailable.
6. GCR: `100*N_supported/N`; null when no eligible active goals or required collections unavailable.
7. WGC: `100*sum(I_j*S_j)/sum(I_j)`; null when no eligible active goals or required collections unavailable.

All numerical scores and diagnostic percentages are bounded 0–100. TAS measures individual strategic contribution; GAS average expected support; SAS importance-weighted current support; TLR connectivity; GCR distribution of support; WGC importance-weighted coverage. Unlinked tasks do not directly reduce SAS. GAS is not goal progress (proportion of linked tasks completed) or achievement (actual outcome attainment).

## 8. Interpretation and precision

| Unrounded score | Level |
|---|---|
| 80–100 | very-strong |
| 60 to below 80 | strong |
| 40 to below 60 | moderate |
| 20 to below 40 | limited |
| 0 to below 20 | low |
| null, invalid or out of range | unassessed |

Thresholds are configurable design conventions, not empirically validated benchmarks. Retain full available precision in normalization, intermediate calculations and aggregation. Classify unrounded scores. Display scores to one decimal and diagnostic percentages to nearest whole percentage; clarify threshold crossings caused by display rounding. Zero means evaluated absence/low support; null means unassessed. Unsupported goals need a distinct explanation from low-impact support.

## 9. Input contracts

Goal: `id` required unique string; `title` recommended string; `category` existing contextual classification (logical domain); `description` optional; `importance` normalized rating; `status` optional lifecycle under compatibility rules; `createdAt` existing metadata.

Task: `id` required unique string; `title` recommended; `goalId` optional string or null; `impact` normalized rating; `completed` Boolean; `priority`, `effort`, `dueDate` reserved for other dimensions; `createdAt`, `completedAt` existing metadata. Explicit collections are arrays. No input mutation.

## 10. Validation and eligibility

Valid entities are non-null non-array objects with valid unique identifiers. Reject empty or whitespace-only IDs; compare exact strings without trimming identities. Goals without explicit lifecycle status are active under current schema compatibility; explicit active goals qualify; inactive, archived and achieved goals are excluded; unknown explicit states are invalid with warning. Open tasks have `completed: false`; completed tasks are excluded; missing or non-Boolean completion is invalid unless a verified compatibility rule is subsequently documented.

| Task condition | TAS | GAS/SAS support | TLR denominator |
|---|---|---|---|
| Open, valid active link | calculated | yes | yes |
| Open, no link | null | no | yes |
| Open, orphaned link | null | no | yes |
| Open, inactive link | null | no | yes |
| Completed | null | no | no |
| Invalid or ambiguous task identity | null | no | no |

An otherwise eligible open task with ambiguous goal linkage remains unassessed and cannot support a goal; preserve the distinction between task identity and relationship integrity. See section 16 for conventions requiring explicit implementation confirmation.

## 11. Public function contracts

| Signature | Return |
|---|---|
| `calculateTaskAlignment(task, goals)` | number or null |
| `calculateGoalAlignment(goal, tasks)` | number or null |
| `calculateSystemAlignment(goals, tasks)` | number or null |
| `calculateTaskLinkageRate(goals, tasks)` | number or null |
| `calculateGoalCoverageRate(goals, tasks)` | number or null |
| `calculateWeightedGoalCoverage(goals, tasks)` | number or null |
| `getAlignmentLevel(score)` | machine-readable level string |
| `analyzeGoalAlignment(goals, tasks)` | comprehensive report object |

Standalone functions and comprehensive analysis must agree for equivalent eligible inputs. A standalone single-entity function cannot detect duplicates outside its supplied arguments. Comprehensive analysis must enforce full collection integrity. Check export collisions before adding functions.

## 12. Comprehensive output schema

```js
{
  schemaVersion: "1.0.0",
  methodologyVersion: "1.0.0",
  system: {
    score: 88.33333333333333, level: "very-strong",
    activeGoalCount: 4, supportedGoalCount: 4, unsupportedGoalCount: 0,
    openTaskCount: 7, linkedOpenTaskCount: 7, unlinkedOpenTaskCount: 0,
    taskLinkageRate: 100, goalCoverageRate: 100, weightedGoalCoverage: 100
  },
  goals: [{
    goalId: "goal-002", title: "Build professional readiness",
    importance: 4, normalizedImportance: 0.8,
    score: 90, level: "very-strong", openTaskCount: 2,
    averageImpact: 4.5, hasSupport: true, weightedContribution: 360,
    supportingTaskIds: ["task-003", "task-004"], status: "supported"
  }],
  tasks: [{
    taskId: "task-003", title: "Develop engineering portfolio",
    goalId: "goal-002", goalImportance: 4, normalizedGoalImportance: 0.8,
    impact: 5, normalizedImpact: 1, score: 80, level: "very-strong",
    status: "assessed", reasonCode: null
  }],
  diagnostics: {
    inputStatus: "valid", isPartial: false,
    inputGoalCount: 4, inputTaskCount: 7,
    invalidGoalCount: 0, invalidTaskCount: 0,
    inactiveGoalCount: 0, completedTaskCount: 0,
    unlinkedTaskCount: 0, orphanedTaskCount: 0,
    inactiveGoalTaskCount: 0, ambiguousGoalTaskCount: 0,
    duplicateGoalIdCount: 0, duplicateTaskIdCount: 0,
    normalizedRatingCount: 0, defaultedRatingCount: 0
  },
  warnings: []
}
```

Illustrative abbreviated entity arrays; system counts refer to the full reference dataset. Scores and percentages are numbers or null; counts are integers; levels/statuses are strings; support IDs are arrays; hasSupport is Boolean when support is known. Weighted contribution is `I_j*GAS_j`, not a normalized score. Goal statuses: supported, unsupported, inactive, invalid. Task statuses: assessed, unlinked, orphaned, inactive-goal, excluded, invalid. Unassessed tasks preserve available impact and identity; absent goal importance and normalized goal importance are null. Example unlinked task: impact 3, normalizedImpact 0.6, score null, level unassessed, status unlinked, reasonCode NO_LINKED_GOAL. System unlinkedOpenTaskCount includes eligible open tasks without an eligible active goal relationship. No automatic timestamp. Engine, schema and methodology versions are independent.

## 13. Diagnostics and warnings

`inputStatus`: valid (valid collections and relevant entities), degraded (recoverable normalization or exclusion), invalid (at least one malformed primary collection). `isPartial` indicates incomplete analysis or fallback assumptions; both invalid collections yield false because no meaningful partial analysis exists. Normal analytical states need not generate warnings. Warnings focus on data quality.

```js
{ code: "RATING_DEFAULTED", severity: "warning", entityType: "task",
  entityId: "task-003", field: "impact", inputValue: null, effectiveValue: 3 }
```

Use JSON-safe warning metadata for undefined, NaN, Infinity and unsupported values. No NaN or Infinity in outputs. Diagnostic reason codes:

| Code | Meaning |
|---|---|
| INVALID_GOALS_INPUT | Invalid goals array |
| INVALID_TASKS_INPUT | Invalid tasks array |
| INVALID_GOAL_OBJECT | Malformed goal |
| INVALID_TASK_OBJECT | Malformed task |
| INVALID_GOAL_ID | Invalid goal identifier |
| INVALID_TASK_ID | Invalid task identifier |
| DUPLICATE_GOAL_ID | Ambiguous goal identity |
| DUPLICATE_TASK_ID | Ambiguous task identity |
| NO_LINKED_GOAL | No goal relationship |
| GOAL_NOT_FOUND | Referenced goal absent |
| GOAL_INACTIVE | Referenced goal inactive |
| GOAL_ID_AMBIGUOUS | Duplicated goal identifier |
| TASK_COMPLETED | Completed task excluded |
| RATING_DEFAULTED | Invalid or missing rating replaced |
| RATING_CLAMPED | Rating adjusted to bounds |
| RATING_COERCED | Supported numeric string converted |
| INVALID_ENTITY_STATUS | Invalid lifecycle/completion state |

There are 17 codes in the original approved table. Invalid entities must not also count as eligible entities. Duplicate counts count distinct duplicated IDs, not records. Normalization/default counting and warning precedence must be defined consistently during preparation implementation (section 16).

## 14. Duplicate and relationship integrity

Exclude all records sharing a duplicate ID within a collection; never choose first or last. Separate goal and task namespaces. A task referring to a duplicated goal is unassessed with GOAL_ID_AMBIGUOUS. Missing links are unlinked; nonexistent targets orphaned; inactive targets inactive-goal. Malformed or ambiguous relationships are invalid at task analytical status. Retain classifications for explanation; never infer strategic value from task title alone.

## 15. Edge-case specifications

| Valid dataset | SAS | TLR | GCR | WGC |
|---|---:|---:|---:|---:|
| No goals, no tasks | null | null | null | null |
| No goals, eligible open tasks | null | 0 | null | null |
| Active goals, no tasks | 0 | null | 0 | 0 |
| Active goals, all tasks completed | 0 | null | 0 | 0 |
| No active goals, eligible open tasks | null | 0 | null | null |

Invalid collections (null, undefined, non-array) differ from valid empty arrays. Invalid goals make goal-dependent metrics unassessed; invalid tasks make task-dependent metrics unassessed, including GAS and SAS. Both invalid: full report contract, null metrics, empty entity arrays, invalid input status, isPartial false, warnings for both collections. Malformed individual records are excluded with warnings; valid remaining information may be analyzed as degraded. Entirely malformed nonempty collections must not masquerade as empty workspaces. Zero denominators return null where specified. Completed tasks return null TAS and are excluded from current aggregation; reopening restores eligibility. Final task completion may reduce GAS to zero, indicating no remaining planned actions, not failed achievement. Missing ratings default; out-of-range clamp; nonfinite default; invalid final scores unassessed.

Application lifecycle: create goal → recalculate coverage and alignment; create task → recalculate relevant scores; edit impact → TAS/GAS/SAS; edit importance → TAS/SAS/WGC; edit priority/effort/deadline → alignment unchanged; complete/reopen task → remove/restore eligibility; delete goal → orphaned links if retained; deactivate goal → exclude from current alignment. Unknown states use verified compatibility or exclusion with warning.

## 16. Application compatibility and implementation conventions

Observed baseline: `js/engine.js` 232 lines, engine version 1.0.0, baseline commit `4100d57`. Existing exports include clamp, safeNumber, normalizeRating, normalizeToUnit, roundTo, parseLocalDate, daysUntilDue, getDeadlineStatus, findGoal, getLinkedTasks, getActiveTasks, getCompletedTasks, calculateGoalProgress, getTaskInputs. Existing app/demo goal fields use category, not domain; goal creation has no explicit status. Task creation uses goalId string (empty for no link), numeric priority/impact/effort, dueDate string, Boolean completed and completion timestamps. Preserve these fields and existing storage format. Do not assume core normalizeToUnit uses proportional normalization; inspect and use explicit division by RATING_MAX if needed. Preserve all Step 22 exports and behavior.

Approved consolidation conventions: exact nonblank string IDs; exclude all duplicate records; count distinct duplicated IDs; accept finite numbers and numeric strings; reject unsupported rating types; missing goal status active; unknown explicit status invalid; missing/non-Boolean task completion excluded unless verified fallback; JSON-safe warning metadata; all-malformed collections cannot yield misleading empty results.

Implementation clarifications to confirm before coding: precise warning precedence for a coerced-and-clamped value; whether normalizedRatingCount counts changed fields or events and whether it includes defaults; representation of unknown support/count fields while preserving the report contract; TLR treatment of malformed/ambiguous goal relationships for otherwise valid open tasks; exact reason-code precedence when multiple defects coexist. These are not new scoring formulas. Resolve explicitly and record before dependent implementation. No claim of executed compatibility tests beyond the supplied baseline evidence.

## 17. Efficiency and integration

Use temporary Maps (goalsById, tasksByGoalId) and duplicate detection with bounded passes, targeting expected O(G+T) comprehensive analysis rather than O(G*T). Reuse prepared data internally; public functions may operate independently. No persistent score cache. Goals and tasks remain authoritative. App coordinates storage, computation and rendering; HTML provides structure, CSS presentation, demo-data demonstration fixtures, engine computation. Recalculate derived report when source data changes. UI formats scores, translates machine-readable levels/reasons and displays warnings. Future snapshots, if introduced, must be timestamped and versioned outside the pure engine.

## 18. Computational invariants

| ID | Requirement |
|---|---|
| INV-01 | All numerical alignment scores in [0,100] |
| INV-02 | Unassessed scores null |
| INV-03 | Linked open tasks <= eligible open tasks |
| INV-04 | Supported goals <= active goals |
| INV-05 | Supported + unsupported = active goals when support known |
| INV-06 | Completed tasks do not influence current aggregation |
| INV-07 | Priority, effort, deadline do not influence alignment |
| INV-08 | Input arrays and objects unmodified |
| INV-09 | Identical inputs produce identical results |
| INV-10 | Reordering valid entities preserves numerical scores within floating-point tolerance |
| INV-11 | Duplicate IDs cannot silently inflate scores |
| INV-12 | No valid output contains NaN or Infinity |
| INV-13 | SAS applies importance exactly once |
| INV-14 | Invalid primary collections cannot produce misleading zero scores |
| INV-15 | Numerical SAS <= numerical WGC |

Proof of INV-15: GAS_j <= 100*S_j. Multiply by positive I_j, sum and divide by total importance. Monotonicity: increasing task impact or goal importance cannot decrease eligible TAS. Scores bounded, comparable, deterministic, robust and interpretable.

## 19. Reference datasets and expected results

| Goal | Importance | Open task impacts | GAS | Weighted contribution | TAS values |
|---|---:|---|---:|---:|---|
| Academic performance | 5 | 5,4 | 90 | 450 | 100,80 |
| Professional readiness | 4 | 5,4 | 90 | 360 | 80,64 |
| Sustainable habits | 4 | 4,3 | 70 | 280 | 64,48 |
| H.E.L.I.X. V1.0 | 5 | 5 | 100 | 500 | 100 |

SAS = 1590/18 = 88.33333333333333; TLR/GCR/WGC = 100; 4 active and supported goals, 7 eligible linked open tasks. Illustrative reference, not live data.

Additional theoretical acceptance cases: all goals supported at impact 5 → SAS 100; four equal-importance goals with GAS 100,100,100,0 → SAS 75; importance 5 unsupported and importance 1 with GAS 100 → SAS 100/6 = 16.666…; five maximum-impact linked tasks covering all goals and five unlinked open tasks → SAS 100, TLR 50; duplicating impact-4 actions with distinct valid IDs preserves GAS 80; minimum ratings → TAS 4; maximum → TAS 100. Goal importance 5 and impact 4 → TAS 80. Goal with impacts 5 and 4 → GAS 90, averageImpact 4.5. Test every normalization example, interpretation boundary, invalid/empty collection case, duplicate and lifecycle rule and all invariants. These are theoretical expected values, not executed unit tests.

## 20. Limitations and safeguards

Ratings subjective and ordinal; numerical operations are heuristic approximations. Tasks may overlap; mean impact does not establish sufficiency or actual achievement. One high-impact task may yield high GAS: show supporting counts. SAS may be 100 despite many unlinked tasks: show TLR separately. Completed tasks leave current support; preserve historical progress in Momentum. Human judgment governs achievement review. Thresholds transparent and configurable. No claim of objective life alignment. Precise SAS definition: importance-weighted average expected support provided by current linked open tasks across active goals. Future work may consider time allocation, competing goals, dependencies, outcome validation and adaptive weighting.

## 21. Implementation acceptance criteria

Preserve Step 22 compatibility; pure computation; implement all seven equations; validate and normalize inputs; consistent structured outputs; graceful malformed-data handling; duplicate detection; unrounded precision; expose calculation components; indexed processing; descriptive modular code; no mutation or persistent-storage access. Preserve all eight public contracts and fifteen invariants. Verify syntax, numerical reference cases, edge cases, determinism, immutability, regression behavior and application integration before declaring Step 23 complete.

Development sequence: 23A conceptual framework; 23B mathematics; 23C contracts; 23D implementation (read-only compatibility, preparation/validation, then scoring); 23E explainable interpretations; 23F computational testing; 23G application integration; 23H final audit and GitHub checkpoint. Documentation checkpoint precedes defensive validation utilities. No implementation completion is asserted by this document.
