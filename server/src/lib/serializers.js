// The only place where database rows (snake_case) become API JSON (camelCase).

// Public name: first name + last initial, e.g. "Amina Hadžić" -> "Amina H."
export function displayName(name) {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0];
  const lastInitial = [...words.at(-1)][0];
  return `${words[0]} ${lastInitial}.`;
}

// What other people may see about a user.
export function toUserSummary(user) {
  return { id: user.id, displayName: displayName(user.name) };
}

// Full account details: only for the user themselves and for the admin user list.
export function toCurrentUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}

// Expects an offer row joined with the volunteer's name as volunteer_name.
export function toOffer(offer) {
  return {
    id: offer.id,
    requestId: offer.request_id,
    volunteer: toUserSummary({ id: offer.volunteer_id, name: offer.volunteer_name }),
    message: offer.message,
    status: offer.status,
    createdAt: offer.created_at,
    updatedAt: offer.updated_at,
  };
}

// A chosen offer, with the request it belongs to: what an admin needs to confirm the match.
export function toChosenOffer(offer) {
  return {
    ...toOffer(offer),
    requestTitle: offer.request_title,
    requester: toUserSummary({ id: offer.requester_id, name: offer.requester_name }),
  };
}

// Expects a request row joined with requester_name, offer_count and awaits_match.
export function toHelpRequestListItem(request, myOffer = null) {
  return {
    id: request.id,
    title: request.title,
    category: request.category,
    status: request.status,
    description: request.description,
    createdAt: request.created_at,
    // null: the person asked anonymously, and this viewer may not know who it is
    requester: request.hide_requester
      ? null
      : toUserSummary({ id: request.requester_id, name: request.requester_name }),
    isAnonymous: request.is_anonymous === 1,
    // Whom a new request is for, if somebody was asked directly. Only the owner and admins see new requests.
    askedVolunteer:
      request.status === 'pending' && request.chosen_volunteer_name
        ? displayName(request.chosen_volunteer_name)
        : null,
    offerCount: request.offer_count,
    awaitsMatch: request.awaits_match === 1,
    myOffer: myOffer && toOffer(myOffer),
  };
}

// Expects the result of getHelpRequest(), which already left out what this viewer may not see.
export function toHelpRequestDetail({ request, thankYou, adminNote, matchedOffer, offers, viewer }) {
  return {
    ...toHelpRequestListItem(request),
    updatedAt: request.updated_at,
    completedAt: request.completed_at,
    hours: request.hours,
    thankYou,
    adminNote,
    matchedVolunteer: matchedOffer && toOffer(matchedOffer).volunteer,
    offers: offers.map(toOffer),
    viewer: { ...viewer, myOffer: viewer.myOffer && toOffer(viewer.myOffer) },
  };
}

// Expects a message row joined with sender_name. The text is sent exactly as it was written:
// the client shows it as plain text, so HTML in it is harmless.
export function toMessage(message, viewer) {
  return {
    id: message.id,
    requestId: message.request_id,
    sender: toUserSummary({ id: message.sender_id, name: message.sender_name }),
    body: message.body,
    createdAt: message.created_at,
    isMine: message.sender_id === viewer.id,
  };
}

// Expects an initiative row joined with creator_name and participant_count.
export function toInitiativeListItem(initiative) {
  return {
    id: initiative.id,
    title: initiative.title,
    description: initiative.description,
    location: initiative.location,
    eventDate: initiative.event_date,
    capacity: initiative.capacity,
    status: initiative.status,
    createdAt: initiative.created_at,
    creator: toUserSummary({ id: initiative.creator_id, name: initiative.creator_name }),
    participantCount: initiative.participant_count,
  };
}

// Expects the result of getInitiative(), which already left out what this viewer may not see.
export function toInitiativeDetail({ initiative, adminNote, participants, attendedCount, viewer }) {
  return {
    ...toInitiativeListItem(initiative),
    updatedAt: initiative.updated_at,
    completedAt: initiative.completed_at,
    adminNote,
    participants: participants.map(toParticipant),
    attendedCount,
    viewer,
  };
}

// attended: true, false, or null when nobody recorded it.
function toParticipant(participant) {
  return {
    user: toUserSummary({ id: participant.user_id, name: participant.user_name }),
    attended: participant.attended === null ? null : participant.attended === 1,
    joinedAt: participant.joined_at,
  };
}

// Expects a row of ideas or skill_offers joined with user_name.
function toPost(post, viewer) {
  const isMine = viewer !== null && post.user_id === viewer.id;
  return {
    id: post.id,
    title: post.title,
    description: post.description,
    status: post.status,
    user: toUserSummary({ id: post.user_id, name: post.user_name }),
    createdAt: post.created_at,
    isMine,
    adminNote: isMine || viewer?.role === 'admin' ? post.admin_note : null,
  };
}

export function toSkillOffer(skill, viewer) {
  return { ...toPost(skill, viewer), category: skill.category, availability: skill.availability };
}

export function toIdea(idea, viewer) {
  return {
    ...toPost(idea, viewer),
    supportCount: idea.support_count,
    isSupported: idea.is_supported === 1,
    initiativeId: idea.initiative_id, // a public action that grew out of it, or null
  };
}

export function toOpportunity(opportunity) {
  return {
    id: opportunity.id,
    title: opportunity.title,
    kind: opportunity.kind,
    organizer: opportunity.organizer,
    description: opportunity.description,
    deadline: opportunity.deadline,
    sourceUrl: opportunity.source_url,
    isSample: opportunity.is_sample === 1,
  };
}

export function toReport(report) {
  return {
    id: report.id,
    kind: report.kind,
    targetId: report.target_id,
    targetTitle: report.target_title,
    reason: report.reason,
    status: report.status,
    reporter: toUserSummary({ id: report.reporter_id, name: report.reporter_name }),
    createdAt: report.created_at,
  };
}

export function toStrategyMeasure(measure) {
  return {
    id: measure.id,
    code: measure.code,
    title: measure.title,
    area: measure.area,
    description: measure.description,
    institution: measure.institution,
    status: measure.status,
    sourceUrl: measure.source_url,
    evidenceNote: measure.evidence_note,
    verifiedAt: measure.verified_at,
    isSample: measure.is_sample === 1,
    updatedAt: measure.updated_at,
  };
}
