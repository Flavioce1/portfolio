// Build-time facts shown in the footer: when the site was built and from which commit.
import { execFileSync } from 'node:child_process'

function readCommit(): string | null {
  // Vercel exposes the commit it is building; locally we ask git.
  const fromVercel = process.env.VERCEL_GIT_COMMIT_SHA
  if (fromVercel) return fromVercel.slice(0, 7)
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return null // not a git repository yet, or no commit
  }
}

export const commit = readCommit()
export const builtAt = new Date()

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    date,
  )
}
