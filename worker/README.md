# ALPEN family AI
Deploy this directory as a standalone Cloudflare Worker. Keep the generated repository private. Do not put real credentials into Git or the example file.

Configure encrypted Worker secrets in Settings → Variables and Secrets:
- OPENROUTER_API_KEY — dedicated OpenRouter key with a $10 total limit, no reset.
- FAMILY_PASS_1 through FAMILY_PASS_3 — separate random 32-character alphanumeric member passwords from a password manager. Unset members are disabled. Rotate a member password to revoke access.

Use the HTTPS workers.dev origin (no trailing slash) as the endpoint constant in src/lib/family.ts in the ALPEN app. Verify POST /login rejects missing credentials before enabling. The client keeps the member credential in memory until logout or reload. Treat it as sensitive. All apps on the same GitHub Pages origin share a trust boundary.

Limits count attempts, including upstream failures. Each member receives 10 per rolling minute and 60 per rolling day. Limit charges at OpenRouter separately. Web search costs extra. No automatic budget notifications. Requests include trip context and up to eight messages. Avoid sensitive chat content.
