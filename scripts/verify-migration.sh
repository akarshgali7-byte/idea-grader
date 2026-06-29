#!/usr/bin/env bash
# =============================================================================
# Busilyze Idea Grader — Post-Migration Verification Script
# =============================================================================
# This script verifies that the migration from lovable.ai-managed infrastructure
# has been completed successfully. It checks:
#   1. Production build succeeds (exit code 0)
#   2. Required environment variables are set and non-empty
#   3. VITE_SUPABASE_URL starts with "https://" and does not reference the old project
#   4. (Optional) Edge Function health check if SUPABASE_URL is accessible
#   5. Placeholder social media links flagged as requiring real URLs
#
# Requirements: 10.7, 10.8
# =============================================================================

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

PASS=0
FAIL=0
WARN=0

pass() {
  echo -e "${GREEN}[PASS]${NC} $1"
  PASS=$((PASS + 1))
}

fail() {
  echo -e "${RED}[FAIL]${NC} $1"
  FAIL=$((FAIL + 1))
}

warn() {
  echo -e "${YELLOW}[WARN]${NC} $1"
  WARN=$((WARN + 1))
}

echo "============================================="
echo " Busilyze Idea Grader Migration Verification"
echo "============================================="
echo ""

# ---------------------------------------------------------------------------
# 1. Production build check
# ---------------------------------------------------------------------------
echo "--- Check 1: Production Build ---"

if npm run build > /dev/null 2>&1; then
  pass "Production build succeeded (npm run build exit code 0)"
else
  fail "Production build failed — run 'npm run build' manually to see errors"
fi

echo ""

# ---------------------------------------------------------------------------
# 2. Required environment variables
# ---------------------------------------------------------------------------
echo "--- Check 2: Environment Variables ---"

# Load .env if present (for local verification)
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

REQUIRED_VARS=("VITE_SUPABASE_URL" "VITE_SUPABASE_PUBLISHABLE_KEY" "VITE_SUPABASE_PROJECT_ID")

for var in "${REQUIRED_VARS[@]}"; do
  val="${!var:-}"
  if [ -z "$val" ]; then
    fail "$var is not set or is empty"
  else
    pass "$var is set"
  fi
done

echo ""

# ---------------------------------------------------------------------------
# 3. VITE_SUPABASE_URL validation
# ---------------------------------------------------------------------------
echo "--- Check 3: Supabase URL Validation ---"

SUPABASE_URL="${VITE_SUPABASE_URL:-}"

if [ -n "$SUPABASE_URL" ]; then
  # Must start with https://
  if [[ "$SUPABASE_URL" == https://* ]]; then
    pass "VITE_SUPABASE_URL starts with https://"
  else
    fail "VITE_SUPABASE_URL does not start with https:// (value: $SUPABASE_URL)"
  fi

  # Must NOT reference old lovable.ai project
  OLD_PROJECT_ID="uqjkgyxzoiacyouuxweh"
  if [[ "$SUPABASE_URL" == *"$OLD_PROJECT_ID"* ]]; then
    fail "VITE_SUPABASE_URL still references the old lovable.ai project ($OLD_PROJECT_ID)"
  else
    pass "VITE_SUPABASE_URL does not reference old lovable.ai project"
  fi
else
  fail "VITE_SUPABASE_URL is empty — cannot validate"
fi

echo ""

# ---------------------------------------------------------------------------
# 4. (Optional) Edge Function health check
# ---------------------------------------------------------------------------
echo "--- Check 4: Edge Function Health Check (Optional) ---"

if [ -n "$SUPABASE_URL" ] && command -v curl &> /dev/null; then
  ANON_KEY="${VITE_SUPABASE_PUBLISHABLE_KEY:-}"
  EDGE_FN_URL="${SUPABASE_URL}/functions/v1/analyze-idea"

  # Send a minimal request to check if the function is reachable
  HTTP_STATUS=$(curl -s -o /dev/null -w '%{http_code}' \
    -X POST "$EDGE_FN_URL" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ANON_KEY" \
    -d '{"idea":"health check test idea for verification purposes only"}' \
    --max-time 30 2>/dev/null) || HTTP_STATUS="000"

  if [ "$HTTP_STATUS" = "000" ]; then
    warn "Edge Function not reachable (connection failed or timed out) — verify deployment manually"
  elif [ "$HTTP_STATUS" = "200" ]; then
    pass "Edge Function returned HTTP 200 — analyze-idea is operational"
  elif [ "$HTTP_STATUS" = "401" ] || [ "$HTTP_STATUS" = "403" ]; then
    warn "Edge Function returned HTTP $HTTP_STATUS — function is deployed but auth may need configuration"
  elif [ "$HTTP_STATUS" = "400" ]; then
    pass "Edge Function returned HTTP 400 — function is deployed and validating input"
  else
    warn "Edge Function returned HTTP $HTTP_STATUS — check function logs for details"
  fi
else
  warn "Skipping Edge Function check (curl not available or SUPABASE_URL not set)"
fi

echo ""

# ---------------------------------------------------------------------------
# 5. Placeholder social media links check
# ---------------------------------------------------------------------------
echo "--- Check 5: Social Media Links ---"

FOOTER_FILE="src/components/Footer.tsx"

if [ -f "$FOOTER_FILE" ]; then
  PLACEHOLDER_COUNT=0

  if grep -q 'href="#"' "$FOOTER_FILE" 2>/dev/null; then
    PLACEHOLDER_COUNT=$(grep -c 'href="#"' "$FOOTER_FILE" 2>/dev/null || echo "0")
    warn "Found $PLACEHOLDER_COUNT placeholder link(s) (href=\"#\") in $FOOTER_FILE — replace with real URLs before public release"
  fi

  if grep -qi 'instagram' "$FOOTER_FILE" 2>/dev/null; then
    if grep -q 'href="#"' "$FOOTER_FILE" 2>/dev/null || ! grep -qi 'instagram.com' "$FOOTER_FILE" 2>/dev/null; then
      warn "Instagram link appears to be a placeholder — update with real URL"
    else
      pass "Instagram link appears to have a real URL"
    fi
  fi

  if grep -qi 'linkedin' "$FOOTER_FILE" 2>/dev/null; then
    if grep -q 'href="#"' "$FOOTER_FILE" 2>/dev/null || ! grep -qi 'linkedin.com' "$FOOTER_FILE" 2>/dev/null; then
      warn "LinkedIn link appears to be a placeholder — update with real URL"
    else
      pass "LinkedIn link appears to have a real URL"
    fi
  fi

  if grep -qi 'gmail\|mailto:' "$FOOTER_FILE" 2>/dev/null; then
    if grep -q 'href="#"' "$FOOTER_FILE" 2>/dev/null || ! grep -qi 'mailto:' "$FOOTER_FILE" 2>/dev/null; then
      warn "Gmail/email link appears to be a placeholder — update with real mailto: URL"
    else
      pass "Email link appears to have a real mailto: URL"
    fi
  fi
else
  warn "Footer component not found at $FOOTER_FILE — cannot check social links"
fi

echo ""

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo "============================================="
echo " Verification Summary"
echo "============================================="
echo -e " ${GREEN}Passed:${NC}   $PASS"
echo -e " ${RED}Failed:${NC}   $FAIL"
echo -e " ${YELLOW}Warnings:${NC} $WARN"
echo "============================================="

if [ $FAIL -gt 0 ]; then
  echo -e "${RED}Migration verification FAILED — resolve the above issues before deploying.${NC}"
  exit 1
else
  if [ $WARN -gt 0 ]; then
    echo -e "${YELLOW}Migration verification PASSED with warnings — review items above.${NC}"
  else
    echo -e "${GREEN}Migration verification PASSED — all checks succeeded.${NC}"
  fi
  exit 0
fi
