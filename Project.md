Goal

Design and implement a thin Experience API that powers a telecom cart on top of a non-persistent
Salesforce cart context. You will write two short specs for Claude Code (Parts A and B), then use
those specs to drive the implementation task (Part C).
Deliverables
• SPEC-A-architecture.md
o Your architecture and abstractions spec. This is written for Claude Code to read
directly.
• SPEC-B-api.md
o Your endpoint contracts spec. Also written for Claude Code to read directly.
• PROMPTS.md
o Exact prompts you gave Claude Code. Include at least one full prompt that pastes the
specs, plus any follow-ups. Add short notes about what you accepted or edited.

• Code in src/ with unit tests in tests/
• Implement the Part C slice described below using Node and TypeScript.
• README.md
• Setup, run, test commands. Brief decisions and tradeoffs. Note any known gaps.

Constraints
• Language: TypeScript on Node 20+. Use any minimal HTTP framework.
• No real Salesforce calls. Implement a SalesforceCartClient test double with realistic behavior,
including context expiry.
• No database. Use in-memory stores and pure functions wherever possible.
• Write unit tests for the critical paths.
• Keep small and cohesive. Production polish is not required, but correctness and clarity are.