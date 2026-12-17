# Learn Prompting

An interactive prompt engineering course: 38 lessons in 9 worlds on a night-time level map, from how a language model reads a prompt to few-shot examples, JSON output, chain of thought, sampling settings, tool use, prompt injection and evals.

- A **simulated model** runs in the page. It is a small rule-based stand-in, not a real AI: it reacts to the parts of your prompt the way the official guides describe real models reacting, and a note under every reply explains why it answered that way (no length given, labels not listed, data mixed with instructions, and so on).
- A **prompt anatomy** view colours each part of your prompt (task, role, audience, length, format, reasons, tags, variables, vague words) and ticks off which ingredients are present, with a token estimate.
- Labs for system prompts and roles, `{{variable}}` templates, few-shot classification, parse-ready JSON (checked with a real `JSON.parse`), step-by-step reasoning with `<answer>` tags, a two-step prompt chain, grounding answers in documents with quotes and citations, fixing a tool definition (name, description, `input_schema`), and defending a summariser against an indirect prompt injection.
- A **next-token sampler** with real temperature, top-k and top-p maths on a toy example, plus a "sample 20 times" button.
- An **eval bench** runs your prompt template on six test reviews (including mixed and sarcastic ones) and grades each reply.
- XP, levels, streaks and badges; progress is saved in your browser.

Every lesson links its sources: Anthropic's Claude Platform Docs (prompting best practices, tool use, reducing hallucinations, mitigating prompt injections, building evaluations, the Messages API), OpenAI's prompt engineering and structured outputs guides and token help article, Google's Gemini prompt design strategies, the OWASP Top 10 for LLM Applications, and the research papers behind each technique on arXiv (few-shot, chain of thought, zero-shot reasoning, self-consistency, ReAct, nucleus sampling, Lost in the Middle, RAG, indirect prompt injection). Because the model is simulated, try your prompts with a real assistant too.
