import { api } from './api'

// Everything that waits for a decision by an admin. Used by the admin panel and the home page.
export async function loadWaiting() {
  const [requests, initiatives, matches, skills, ideas, reports] = await Promise.all([
    api.help.list({ scope: 'all', status: 'pending' }),
    api.initiatives.list({ scope: 'all', status: 'pending' }),
    api.admin.matches(),
    api.skills.list('pending'),
    api.ideas.list('pending'),
    api.admin.reports(),
  ])
  return {
    requests: requests.items,
    initiatives: initiatives.items,
    matches: matches.items,
    skills: skills.items,
    ideas: ideas.items,
    openReports: reports.items.filter((report) => report.status === 'open').length,
    // All except the reports, which have their own tab
    count:
      requests.items.length +
      initiatives.items.length +
      matches.items.length +
      skills.items.length +
      ideas.items.length,
  }
}

export type Waiting = Awaited<ReturnType<typeof loadWaiting>>
