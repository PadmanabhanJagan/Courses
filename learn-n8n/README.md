# Learn n8n

An interactive n8n workflow automation course: 34 lessons in 9 worlds on a night-time level map, from triggers and items to expressions, routing, the Code node, APIs, schedules, webhooks, error handling and AI agents.

- A **workflow simulator** runs in the page. It follows n8n's data model (an array of items, each with a `json` object), its `{{ }}` expressions (`$json`, `$('Node name').item.json`, `.first()`, `.last()`, `.all()`, `$input.all()`), and the behaviour of its core nodes as described in the n8n docs.
- Nodes: Manual Trigger, Schedule Trigger, Webhook, Edit Fields (Set), Filter, If, Switch, Merge (append, combine by matching fields or position), Code (Run Once for All Items / for Each Item, real JavaScript), HTTP Request (query, body, saved credential), Split Out, Aggregate, Sort, Limit, Remove Duplicates, Respond to Webhook, Stop and Error and No Operation, plus the Retry On Fail and On Error settings.
- The canvas draws the workflow with item counts on every connection; click a node to edit its parameters in the side panel and to see its input and output as a table or JSON. You can add, delete and connect nodes.
- A fake API at `api.example.com` (customers, orders with pages, weather, tickets, a private endpoint that needs a credential, and a flaky endpoint for retries).
- A **cron explainer** for the Schedule Trigger shows the next run times of any 5-field cron expression.
- XP, levels, streaks and badges; progress is saved in your browser.

Every lesson links its source pages in the official n8n documentation (docs.n8n.io). This is a learning simulator, not n8n itself: node names and options follow n8n, and what you learn carries over to a real n8n instance.
