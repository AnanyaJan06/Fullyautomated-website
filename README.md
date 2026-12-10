
# Automobilic

Before deploying the frontend, set `NEXT_PUBLIC_SITE_URL` to the public canonical origin of the website (for example, `https://www.your-domain.com`). Next.js uses it to build absolute canonical URLs from the app's metadata.

## User roles

New public signups are always assigned the `customer` role. Never add a public role selector or accept a role from signup input.

To grant the first administrator role, create the account through the normal signup flow, then run this one-time command from `backend` using the intended database environment:

```sh
npm run promote:admin -- --email admin@example.com
```

The command only promotes an existing matching account. Admin API routes must use `requireAuth` followed by `requireRole('admin')`; the role middleware reads the current role from MongoDB so role changes apply immediately. Frontend dashboard checks improve navigation and messaging but are not authorization; all protected data and actions must be enforced by the backend.
