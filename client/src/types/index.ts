// The JSON shapes the API sends (BUILD_PLAN A9.2). Dates are ISO strings in UTC.

export type Role = 'user' | 'admin'
export type HelpStatus = 'pending' | 'open' | 'matched' | 'completed' | 'rejected' | 'cancelled'
export type OfferStatus = 'pending' | 'chosen' | 'accepted' | 'declined' | 'withdrawn'
export type InitiativeStatus = 'pending' | 'approved' | 'completed' | 'rejected' | 'cancelled'
export type StrategyStatus = 'not_verified' | 'planned' | 'in_progress' | 'implemented'
export type PostStatus = 'pending' | 'approved' | 'rejected' | 'closed'
export type OpportunityKind = 'scholarship' | 'internship' | 'training' | 'competition' | 'other'
export type ReportKind = 'request' | 'chat' | 'initiative' | 'skill' | 'idea'
export type Category = 'cv_career' | 'tutoring' | 'interview' | 'digital_skills' | 'other'
export type Area =
  | 'education'
  | 'employment'
  | 'health'
  | 'culture_sport'
  | 'participation'
  | 'social'

// --- Users ---

export interface UserSummary {
  id: number
  displayName: string
}

export interface CurrentUser {
  id: number
  name: string
  email: string
  role: Role
  createdAt: string
}

export interface AdminUser extends CurrentUser {
  requestCount: number
  offerCount: number
  initiativeCount: number
}

// --- Help requests ---

export interface Offer {
  id: number
  requestId: number
  volunteer: UserSummary
  message: string
  status: OfferStatus
  createdAt: string
  updatedAt: string
}

// A volunteer whom the owner has chosen. An admin has to confirm the match.
export interface ChosenOffer extends Offer {
  requestTitle: string
  requester: UserSummary
}

export interface HelpRequestListItem {
  id: number
  title: string
  category: Category
  status: HelpStatus
  description: string
  createdAt: string
  requester: UserSummary | null // null: somebody anonymous
  isAnonymous: boolean
  askedVolunteer: string | null // on a new request: whom the owner asked directly
  offerCount: number
  awaitsMatch: boolean // a volunteer is chosen, but not confirmed yet
  myOffer: Offer | null
}

export interface HelpRequestDetail extends HelpRequestListItem {
  updatedAt: string
  completedAt: string | null
  hours: number | null
  thankYou: string | null
  adminNote: string | null
  matchedVolunteer: UserSummary | null
  offers: Offer[]
  viewer: {
    isOwner: boolean
    isAdmin: boolean
    isMatchedVolunteer: boolean
    myOffer: Offer | null
    canEdit: boolean
    canCancel: boolean
    canOffer: boolean
    canComplete: boolean
    canReadChat: boolean
    canWriteChat: boolean
  }
}

export interface Message {
  id: number
  requestId: number
  sender: UserSummary
  body: string
  createdAt: string
  isMine: boolean
}

// --- Initiatives ---

export interface InitiativeListItem {
  id: number
  title: string
  description: string
  location: string
  eventDate: string
  capacity: number | null
  status: InitiativeStatus
  createdAt: string
  creator: UserSummary
  participantCount: number
}

export interface Participant {
  user: UserSummary
  attended: boolean | null
  joinedAt: string
}

export interface InitiativeDetail extends InitiativeListItem {
  updatedAt: string
  completedAt: string | null
  adminNote: string | null
  participants: Participant[]
  attendedCount: number | null
  viewer: {
    isCreator: boolean
    isAdmin: boolean
    isJoined: boolean
    canEdit: boolean
    canJoin: boolean
    canLeave: boolean
    canCancel: boolean
    canComplete: boolean
  }
}

// --- Skill offers and ideas ---

export interface Post {
  id: number
  title: string
  description: string
  status: PostStatus
  user: UserSummary
  createdAt: string
  isMine: boolean
  adminNote: string | null
}

export interface SkillOffer extends Post {
  category: Category
  availability: string
}

export interface Idea extends Post {
  supportCount: number
  isSupported: boolean
  initiativeId: number | null
}

export type PostScope = 'public' | 'mine' | 'pending'

// --- Opportunities, reports, confirmation ---

export interface OpportunityInput {
  title: string
  kind: OpportunityKind
  organizer: string
  description: string
  deadline: string | null
  sourceUrl: string
  isSample: boolean
}

export interface Opportunity extends OpportunityInput {
  id: number
}

export interface Report {
  id: number
  kind: ReportKind
  targetId: number
  targetTitle: string | null
  reason: string
  status: 'open' | 'resolved'
  reporter: UserSummary
  createdAt: string
}

export interface Volunteering {
  name: string
  totalHours: number
  help: { category: Category; hours: number; completedAt: string; thankYou: string | null }[]
  actions: { title: string; eventDate: string; isOrganizer: boolean }[]
}

// --- Strategy ---

export interface StrategyMeasure {
  id: number
  code: string
  title: string
  area: Area
  description: string
  institution: string
  status: StrategyStatus
  sourceUrl: string
  evidenceNote: string | null
  verifiedAt: string | null
  isSample: boolean
  updatedAt: string
}

// --- Statistics ---

export interface Stats {
  help: {
    total: number
    open: number
    matched: number
    completed: number
    volunteerHours: number
    activeVolunteers: number
    offers: number
  }
  initiatives: {
    total: number
    upcoming: number
    completed: number
    participants: number
    attended: number
  }
  strategy: {
    total: number
    byStatus: Record<StrategyStatus, number>
    sampleCount: number
  }
  generatedAt: string
}

// --- What the client sends ---

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface HelpRequestInput {
  title: string
  category: Category
  description: string
  isAnonymous?: boolean
}

export type AskInput = Omit<HelpRequestInput, 'category'>

export interface SkillInput {
  title: string
  category: Category
  description: string
  availability: string
}

export interface IdeaInput {
  title: string
  description: string
}

export interface HelpRequestQuery {
  scope?: 'board' | 'mine' | 'volunteering' | 'all'
  status?: HelpStatus
  category?: Category
  q?: string
}

export interface InitiativeInput {
  title: string
  description: string
  location: string
  eventDate: string
  capacity: number | null
  ideaId?: number
}

export interface InitiativeQuery {
  scope?: 'public' | 'mine' | 'all'
  status?: InitiativeStatus
  q?: string
}

export interface AttendanceEntry {
  userId: number
  attended: boolean
}

export interface StrategyMeasureInput {
  code: string
  title: string
  area: Area
  description: string
  institution: string
  status: StrategyStatus
  sourceUrl: string
  evidenceNote: string | null
  verifiedAt: string | null
  isSample: boolean
}

export interface StrategyQuery {
  area?: Area
  status?: StrategyStatus
  q?: string
}

// --- Errors (A9.1) ---

export interface FieldError {
  rule: string
  params: Record<string, string | number | string[]>
}

export type FieldErrors = Record<string, FieldError>
