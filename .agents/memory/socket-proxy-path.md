---
name: Socket.io proxy path
description: Socket.io server and client must both use /api/socket.io path to work through the shared reverse proxy
---

The shared Replit reverse proxy routes `/api` → port 8080 (api-server). Socket.io is mounted on the raw HTTP server (not Express), so the client connecting to `window.location.origin/socket.io` bypasses the proxy entirely.

**Rule:** Always set `path: "/api/socket.io"` in both:
- Server: `new SocketServer(httpServer, { path: "/api/socket.io" })`
- Client: `io(window.location.origin, { path: "/api/socket.io" })`

**Why:** The proxy only matches `/api` prefix requests to forward to port 8080. A bare `/socket.io` path hits the proxy but doesn't match any service route.

**How to apply:** Any time socket.io is added to a project behind the shared proxy, set both the server path and client path to include the API base prefix.
