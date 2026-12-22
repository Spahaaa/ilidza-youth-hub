// What somebody has done for others, for the printable confirmation. It is only for themselves.
// The people they helped are left out: they didn't agree to be on somebody's paper.
export function getVolunteering(db, user) {
  const help = db
    .prepare(
      `SELECT r.category, r.hours, r.completed_at AS completedAt, r.thank_you AS thankYou
       FROM help_requests r
       JOIN volunteer_offers o ON o.request_id = r.id
       WHERE o.volunteer_id = ? AND o.status = 'accepted' AND r.status = 'completed'
       ORDER BY r.completed_at DESC, r.id DESC`,
    )
    .all(user.id);
  const actions = db
    .prepare(
      `SELECT i.title, i.event_date AS eventDate, i.creator_id = @userId AS isOrganizer
       FROM initiatives i
       LEFT JOIN initiative_participants p ON p.initiative_id = i.id AND p.user_id = @userId
       WHERE i.status = 'completed' AND (i.creator_id = @userId OR p.attended = 1)
       ORDER BY i.event_date DESC, i.id DESC`,
    )
    .all({ userId: user.id })
    .map((action) => ({ ...action, isOrganizer: action.isOrganizer === 1 }));
  return {
    name: user.name,
    totalHours: help.reduce((sum, item) => sum + item.hours, 0),
    help,
    actions,
  };
}
