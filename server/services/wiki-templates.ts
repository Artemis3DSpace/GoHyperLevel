/**
 * Page templates of the Wiki. Plain Markdown in the wiki's own syntax (checklists, callouts, tables);
 * `{{datum}}`, `{{autor}}` and `{{projekt}}` are filled in when a page is created from a template.
 */

export interface WikiTemplate {
  key: string;
  name: string;
  description: string;
  icon: string;
  title: string;
  body: string;
  /** Sub-pages created below the page (the handbook). */
  children?: { title: string; icon?: string; body: string }[];
}

export const WIKI_TEMPLATES: WikiTemplate[] = [
  {
    key: 'meeting',
    name: 'Meeting notes',
    description: 'Agenda, notes, decisions and tasks for a meeting.',
    icon: '📝',
    title: 'Meeting {{datum}}',
    body: `| | |
|---|---|
| **Date** | {{datum}} |
| **Attendees** | |
| **Minutes** | {{autor}} |

## Agenda
1. Point one
2. Point two

## Notes
-

## Decisions
> [!TIP] Decided
> What was decided – and by whom?

## Tasks
- [ ] Task – owner – due date
- [ ] Task – owner – due date

## Next meeting
`,
  },
  {
    key: 'sop',
    name: 'Process / SOP',
    description: 'A standard operating procedure: purpose, steps, checklist and common errors.',
    icon: '📋',
    title: 'Process: Name of the process',
    body: `> [!INFO] Purpose
> In one sentence: why does this process exist and when is it needed?

| | |
|---|---|
| **Owner** | {{autor}} |
| **Applies to** | {{projekt}} |
| **Last reviewed** | {{datum}} |

## Prerequisites
- Access to …
- Template / documents …

## Steps
1. First step – what exactly happens?
2. Second step
3. Third step
4. Review and document the outcome

## Checklist before completion
- [ ] Everything complete
- [ ] Client informed
- [ ] Outcome filed

## Common mistakes
> [!WARNING] Attention
> What tends to go wrong from experience – and how do we avoid it?

## Questions?
Contact: {{autor}}
`,
  },
  {
    key: 'brief',
    name: 'Project Briefing',
    description: 'Objectives, scope, milestones and risks on a single page.',
    icon: '🎯',
    title: 'Briefing: Project name',
    body: `> [!NOTE] At a glance
> What is it about, who is it for – and how will we know it succeeded?

## Goal
-

## Background
Why now? What triggered this?

## Target audience
-

## Scope
**Included:**
- …

**Not included:**
- …

## Milestones
| Milestone | Owner | Due |
|---|---|---|
| Kick-off | {{autor}} | |
| First draft | | |
| Sign-off | | |

## Budget & timeline
-

## Risks
- [ ] Risk – mitigation

## Stakeholders
- {{autor}} (Project lead)

*As of: {{datum}}*
`,
  },
  {
    key: 'handbook',
    name: 'Onboarding handbook',
    description: 'Welcome page with three subpages: First week, Tools & Access, Team & Culture.',
    icon: '🚀',
    title: 'Welcome to {{projekt}}',
    body: `> [!SUCCESS] Great to have you here!
> This handbook guides you through your first weeks. Everything important is here – and please add anything that is missing.

## How this handbook is structured
- **First week** – step by step through your first days
- **Tools & Access** – what we work with and where to get access
- **Team & Culture** – who does what, how we work together

## Your point of contact
{{autor}} will help you with any questions.

## Quick links
- Ask questions in Team chat – use the #general channel
- Key procedures are documented as dedicated pages (Process / SOP) in this wiki

*Last updated: {{datum}}*
`,
    children: [
      {
        title: 'First week',
        icon: '📅',
        body: `## Day 1
- [ ] Receive access (email, CRM, Team chat)
- [ ] Meet the team
- [ ] Read this handbook

## Days 2–3
- [ ] Shadow a client case
- [ ] Go through the key processes (SOPs)
- [ ] Take on your first small task

## End of week
- [ ] Feedback catch-up with {{autor}}
- [ ] Collect open questions and add them here
`,
      },
      {
        title: 'Tools & Access',
        icon: '🧰',
        body: `| Tool | Purpose | Access via |
|---|---|---|
| HyperLevel | CRM, inbox, tasks | {{autor}} |
| Team chat | Quick coordination | Invite in CRM |
| Wiki | Knowledge and processes | you’re already here |

> [!WARNING] Passwords
> Passwords never belong in the wiki – use the password manager for those.
`,
      },
      {
        title: 'Team & Culture',
        icon: '🤝',
        body: `## Who does what
| Name | Role | Reachable via |
|---|---|---|
| {{autor}} | Onboarding contact | Team chat |

## How we work together
- Questions are welcome – better to ask once too often
- Decisions are written down (wiki or task)
- Client enquiries are answered the same day
`,
      },
    ],
  },
  {
    key: 'blank',
    name: 'Blank page',
    description: 'Start without any specifications.',
    icon: '📄',
    title: 'New page',
    body: '',
  },
];

export const templateByKey = (key: string) => WIKI_TEMPLATES.find((t) => t.key === key);

/** Fills the placeholders of a template. */
export function fillTemplate(text: string, vars: { datum: string; autor: string; projekt: string }): string {
  return text.replace(/\{\{\s*(datum|autor|projekt)\s*\}\}/g, (_m, k: 'datum' | 'autor' | 'projekt') => vars[k] ?? '');
}
