# AZIZ WEB AI TEAM — Phase 1

This feature adds an admin-only AI team API to the existing AZIZ WEB FastAPI application. It does not replace the existing Next.js, FastAPI, aiogram or PostgreSQL architecture.

## Agents
- CEO: chooses up to four specialist agents and writes the final report.
- Developer: implementation plans and code guidance.
- Marketing: campaigns and growth experiments.
- Support: customer support flows and FAQ.
- Finance: estimates and business calculations.
- Analyst: research framing and hypotheses.
- QA: reviews the team's output.

In this first phase agents can analyze and draft only. They do not have tools to send messages, change subscriptions, deploy code, access customer records, or make payments. Those capabilities require separate scoped permissions and owner approval.

## Dashboard
The AI Team tab is available inside the existing administrator panel at /admin after the branch is deployed. It uses the existing admin session stored by the platform frontend.

## API
All endpoints require the existing platform administrator authentication (Authorization: Bearer <session token>).

- GET /api/ai-team/agents
- GET /api/ai-team/tasks?limit=20
- POST /api/ai-team/tasks with JSON body {"prompt":"..."}

## Setup
1. Create a Gemini API key in Google AI Studio.
2. Add GEMINI_API_KEY as a server-side secret in the current hosting provider. Never put it in Next.js public environment variables or commit it.
3. Optionally set GEMINI_MODEL (default: gemini-2.5-flash).
4. Deploy the branch and call the endpoints using an administrator session.

The Gemini free tier is subject to provider quotas and model availability. This feature is not guaranteed to run at unlimited volume or at zero cost.

## Current limitations
- Task execution is synchronous and bounded by the hosting provider's request timeout. A durable queue/worker is the next phase.
- The first version stores full prompts and agent outputs in the task record. Do not submit secrets, payment data, or sensitive customer information.
- The API is admin-only and has no public customer-facing access.
