# Busilyze Idea Grader — Post-Migration Checklist

This checklist tracks the completion status of the lovable.ai migration. Each item should be verified before public deployment.

## Migration Tasks

- [ ] lovable-tagger removed from package.json
- [ ] Vite config cleaned of lovable-tagger plugin
- [ ] npm run build succeeds
- [ ] Environment variables point to self-managed Supabase project
- [ ] analyze-idea Edge Function deployed and returning valid Grade_Response
- [ ] supabase gen types working for type regeneration
- [ ] Social media links updated from # to real URLs (Instagram, LinkedIn, Gmail)
- [ ] HTTPS enforced via Vercel headers
- [ ] CSP headers configured correctly

## Verification

Run the automated verification script to check critical migration criteria:

```bash
./scripts/verify-migration.sh
```

The script validates:
1. Production build completes without errors
2. All required environment variables are set and non-empty
3. VITE_SUPABASE_URL uses HTTPS and does not reference the old lovable.ai project
4. Edge Function health check (optional, if endpoint is reachable)
5. Placeholder social media links are flagged for replacement

## Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL | `https://your-project-id.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public anon key for client-side access | `eyJhbGciOiJIUzI1...` |
| `VITE_SUPABASE_PROJECT_ID` | Project identifier for CLI tools | `your-project-id` |

## Notes

- The `lovable-tagger` package was a development-only dependency used by the lovable.ai platform for component attribution. It is not required for production.
- After migration, types can be regenerated with: `npm run gen:types`
- Social media links in the Footer component must be updated from placeholder `#` values to real URLs before public launch.
