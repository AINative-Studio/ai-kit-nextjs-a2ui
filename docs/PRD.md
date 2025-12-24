# Product Requirements Document: @ainative/ai-kit-nextjs-a2ui (Next.js Renderer)

**Version:** 1.0
**Status:** Planning
**Timeline:** Weeks 5-7 (Phase 2)
**Story Points:** 26
**Last Updated:** 2025-12-23

---

## Executive Summary

Extend the React A2UI renderer with Next.js-specific features including Server Components, Server Actions, Streaming SSR, and Edge Runtime support. Enable AI agents to generate SEO-friendly, server-rendered UIs while maintaining security by keeping API keys server-side.

---

## Problem Statement

**Current State:**
- React renderer is client-side only (no SEO)
- API keys exposed to browser
- No streaming support for progressive rendering
- Missing Next.js-specific optimizations

**Target Users:**
- Next.js developers building AI-powered web apps
- Teams needing SEO for agent-generated content
- Enterprise developers requiring server-side security

**Pain Points:**
1. Agent-generated UIs invisible to search engines
2. API keys must be sent to client for WebSocket
3. Full-page blocking while agent generates UI
4. High latency for global users

---

## Solution Overview

A Next.js library (`@ainative/ai-kit-nextjs-a2ui`) that:

1. **Server Components** - Pre-render A2UI on server for SEO
2. **Server Actions** - Secure agent communication without exposing keys
3. **Streaming SSR** - Progressive rendering like ChatGPT
4. **Edge Runtime** - Deploy to CloudFlare/Vercel Edge for low latency

---

## Goals & Objectives

### Primary Goals
1. ✅ Server-side A2UI rendering for SEO
2. ✅ Server Actions for secure agent communication
3. ✅ Streaming SSR for progressive UI updates
4. ✅ Edge Runtime support (< 50ms response time)

### Success Metrics
- **SEO:** A2UI visible in HTML source
- **Security:** Zero API keys in client bundle
- **Performance:** TTFB < 200ms, Edge < 50ms
- **Streaming:** Progressive render like ChatGPT

### Non-Goals
- ❌ Support for Pages Router (App Router only)
- ❌ Support for Next.js < 14
- ❌ Custom edge runtimes (Deno, etc.)

---

## Technical Requirements

### Dependencies
```json
{
  "next": "^14.0.0",
  "@ainative/ai-kit-a2ui": "^1.0.0",
  "@ainative/ai-kit-a2ui-core": "^1.0.0",
  "react": "^18.3.0",
  "react-dom": "^18.3.0"
}
```

### Next.js Requirements
- **Version:** 14.0+
- **Router:** App Router (not Pages Router)
- **Runtime:** Node.js + Edge Runtime
- **Features:** Server Components, Server Actions, Streaming

---

## Component Mapping (4 New Components)

| Component | Purpose | Runtime | Priority |
|-----------|---------|---------|----------|
| A2UIServerRenderer | Pre-render on server | Server Component | P0 |
| A2UIStreamingRenderer | Progressive rendering | Server Component | P0 |
| A2UIEdgeHandler | Edge runtime support | Edge | P1 |
| useA2UIServerState | Server state hook | Client | P0 |

---

## API Design

### Server Component (SSR)
```typescript
// app/dashboard/page.tsx (Server Component)
import { A2UIServerRenderer } from '@ainative/ai-kit-nextjs-a2ui/server';

export default async function DashboardPage() {
  // Fetch initial A2UI state on server (SEO-friendly!)
  const initialComponents = await fetchA2UIFromAgent();

  return (
    <A2UIServerRenderer
      initialComponents={initialComponents}
      agentUrl={process.env.AGENT_URL} // Server-side only!
    />
  );
}
```

### Server Actions (Secure)
```typescript
// actions/a2ui.ts ('use server')
'use server';

import { sendAgentAction } from '@ainative/ai-kit-nextjs-a2ui/actions';

export async function submitForm(formData: FormData) {
  // API key stays on server!
  return await sendAgentAction({
    agentUrl: process.env.AGENT_URL,
    apiKey: process.env.AGENT_API_KEY,
    action: 'submit',
    data: Object.fromEntries(formData)
  });
}
```

### Streaming SSR
```typescript
// app/chat/page.tsx
import { A2UIStreamingRenderer } from '@ainative/ai-kit-nextjs-a2ui/streaming';

export default function ChatPage() {
  return (
    <A2UIStreamingRenderer
      agentUrl={process.env.AGENT_URL}
      fallback={<LoadingSkeleton />}
    />
  );
}
```

### Edge Runtime
```typescript
// middleware.ts or route handler
import { A2UIEdgeHandler } from '@ainative/ai-kit-nextjs-a2ui/edge';

export const config = {
  runtime: 'edge',
};

export default A2UIEdgeHandler({
  agentUrl: process.env.AGENT_URL,
});
```

---

## User Stories

### Story 1: SEO-Friendly Agent UIs
**As a** marketing manager
**I want** agent-generated content visible to Google
**So that** our AI features rank in search results

**Acceptance Criteria:**
- A2UI components in HTML source (view source)
- Google Search Console indexes content
- Lighthouse SEO score > 90
- Meta tags work correctly

---

### Story 2: Secure API Communication
**As a** security engineer
**I want** API keys never exposed to browsers
**So that** our agent endpoints stay secure

**Acceptance Criteria:**
- No API keys in client bundle
- Server Actions handle all agent communication
- WebSocket connections server-initiated only
- Environment variables server-only

---

### Story 3: Progressive Rendering
**As a** UX designer
**I want** UI to appear progressively like ChatGPT
**So that** users see content faster

**Acceptance Criteria:**
- Components stream in as agent generates them
- Loading skeletons show pending components
- No full-page blocking
- React 18 Suspense integration

---

### Story 4: Global Low Latency
**As a** product manager
**I want** sub-50ms response times globally
**So that** international users have great UX

**Acceptance Criteria:**
- Edge Runtime support
- Deploy to Vercel/CloudFlare Edge
- Response time < 50ms (P50)
- Bundle size < 50 KB for edge

---

## Implementation Timeline

### Week 5: Server Components & App Router
- [x] Issue #1: Next.js package setup (2 pts)
- [x] Issue #2: A2UIServerRenderer (3 pts)
- [x] Issue #3: Server Actions (3 pts)
- **Deliverable:** Server-side rendering works

### Week 6: Streaming & Edge
- [x] Issue #4: A2UIStreamingRenderer (3 pts)
- [x] Issue #5: A2UIEdgeHandler (2 pts)
- [x] Issue #6: Next.js hooks (2 pts)
- **Deliverable:** Streaming and Edge support

### Week 7: Testing & Examples
- [x] Issue #7: Tests (3 pts)
- [x] Issue #8: E-commerce example (2 pts)
- [x] Issue #9: Streaming dashboard (2 pts)
- [x] Issue #10: Edge chat (2 pts)
- [x] Issue #11: Documentation (2 pts)
- **Deliverable:** Production-ready v0.1.0

**Total:** 26 story points

---

## Testing Strategy

### Server Component Tests
- Pre-rendering works
- SEO meta tags correct
- Data fetching on server

### Server Action Tests
- API keys never in client
- Actions execute server-side
- Error handling

### Streaming Tests
- Progressive rendering
- Suspense boundaries
- Fallback components

### Edge Runtime Tests
- Bundle size < 50 KB
- Response time < 50ms
- Node.js APIs not used

---

## Dependencies & Risks

### Critical Dependencies
1. **Next.js 14+** - Server Components, Streaming
2. **@ainative/ai-kit-a2ui** - React renderer (Phase 1)
3. **@ainative/ai-kit-a2ui-core** - Core utilities

### Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Next.js breaking changes | High | Pin versions, test upgrades |
| Edge Runtime limitations | Medium | Document unsupported features |
| SSR hydration mismatches | High | Thorough testing, type safety |

---

## Success Criteria

### Must Have (P0)
- ✅ Server Components work
- ✅ Server Actions secure
- ✅ SEO visible
- ✅ Edge Runtime < 50ms

### Should Have (P1)
- Streaming SSR
- Middleware support
- Incremental Static Regeneration (ISR)

### Nice to Have (P2)
- Partial Prerendering (PPR)
- React Server Components streaming
- Advanced caching strategies

---

## Launch Plan

- **Alpha:** Week 5
- **Beta:** Week 6
- **Stable:** Week 7 (v1.0.0)

---

## Related Documents
- React PRD: `/tmp/aikit-a2ui-repos/ai-kit-a2ui/docs/PRD.md`
- Next.js Docs: https://nextjs.org/docs
- Repository: https://github.com/AINative-Studio/ai-kit-nextjs-a2ui
