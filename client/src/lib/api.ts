import type {
  AdminUser,
  AttendanceEntry,
  ChosenOffer,
  CurrentUser,
  FieldErrors,
  HelpRequestDetail,
  HelpRequestInput,
  HelpRequestListItem,
  HelpRequestQuery,
  InitiativeDetail,
  InitiativeInput,
  InitiativeListItem,
  InitiativeQuery,
  LoginInput,
  Message,
  Offer,
  RegisterInput,
  Stats,
  StrategyMeasure,
  StrategyMeasureInput,
  StrategyQuery,
} from '@/types'

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'
type Items<T> = { items: T[] }

// Every failed request ends up as an ApiError. Show it with errorText() from lib/errorText.ts.
export class ApiError extends Error {
  status: number
  code: string
  fields: FieldErrors

  constructor(status: number, code: string, message: string, fields: FieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

const networkError = () => new ApiError(0, 'NETWORK', "Can't reach the server. Please try again.")

// AuthContext registers here, to log the user out when the session has expired.
let onSessionExpired: (() => void) | null = null
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw networkError()
  }

  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (response.ok) return data as T

  // If it isn't our error format, the answer came from the proxy: the server isn't running.
  if (!data?.error?.code) throw networkError()
  const { code, message, fields } = data.error
  if (response.status === 401 && !path.startsWith('/auth/')) onSessionExpired?.()
  throw new ApiError(response.status, code, message, fields)
}

// { scope: 'mine', q: '' } -> "?scope=mine" (empty values are left out)
function toQuery(params: object = {}): string {
  const filled = Object.entries(params).filter(([, value]) => value !== undefined && value !== '')
  const query = new URLSearchParams(filled.map(([key, value]) => [key, String(value)])).toString()
  return query ? `?${query}` : ''
}

export const api = {
  auth: {
    me: () => request<CurrentUser>('GET', '/auth/me'),
    login: (input: LoginInput) => request<CurrentUser>('POST', '/auth/login', input),
    register: (input: RegisterInput) => request<CurrentUser>('POST', '/auth/register', input),
    logout: () => request<void>('POST', '/auth/logout'),
  },
  help: {
    list: (query?: HelpRequestQuery) =>
      request<Items<HelpRequestListItem>>('GET', `/help-requests${toQuery(query)}`),
    get: (id: number) => request<HelpRequestDetail>('GET', `/help-requests/${id}`),
    create: (input: HelpRequestInput) => request<HelpRequestDetail>('POST', '/help-requests', input),
    update: (id: number, input: Partial<HelpRequestInput>) =>
      request<HelpRequestDetail>('PATCH', `/help-requests/${id}`, input),
    cancel: (id: number) => request<HelpRequestDetail>('POST', `/help-requests/${id}/cancel`),
    complete: (id: number, hours: number | string) =>
      request<HelpRequestDetail>('POST', `/help-requests/${id}/complete`, { hours }),
    offer: (id: number, message?: string) =>
      request<Offer>('POST', `/help-requests/${id}/offers`, { message }),
    messages: (id: number, after?: number) =>
      request<Items<Message>>('GET', `/help-requests/${id}/messages${toQuery({ after })}`),
    sendMessage: (id: number, body: string) =>
      request<Message>('POST', `/help-requests/${id}/messages`, { body }),
  },
  offers: {
    accept: (id: number) => request<HelpRequestDetail>('POST', `/offers/${id}/accept`),
    decline: (id: number) => request<Offer>('POST', `/offers/${id}/decline`),
    withdraw: (id: number) => request<Offer>('POST', `/offers/${id}/withdraw`),
  },
  initiatives: {
    list: (query?: InitiativeQuery) =>
      request<Items<InitiativeListItem>>('GET', `/initiatives${toQuery(query)}`),
    get: (id: number) => request<InitiativeDetail>('GET', `/initiatives/${id}`),
    create: (input: InitiativeInput) => request<InitiativeDetail>('POST', '/initiatives', input),
    update: (id: number, input: Partial<InitiativeInput>) =>
      request<InitiativeDetail>('PATCH', `/initiatives/${id}`, input),
    join: (id: number) => request<InitiativeDetail>('POST', `/initiatives/${id}/join`),
    leave: (id: number) => request<InitiativeDetail>('POST', `/initiatives/${id}/leave`),
    cancel: (id: number) => request<InitiativeDetail>('POST', `/initiatives/${id}/cancel`),
    complete: (id: number, attendance: AttendanceEntry[]) =>
      request<InitiativeDetail>('POST', `/initiatives/${id}/complete`, { attendance }),
  },
  strategy: {
    list: (query?: StrategyQuery) =>
      request<Items<StrategyMeasure>>('GET', `/strategy${toQuery(query)}`),
    get: (id: number) => request<StrategyMeasure>('GET', `/strategy/${id}`),
  },
  stats: {
    get: () => request<Stats>('GET', '/stats'),
  },
  admin: {
    users: () => request<Items<AdminUser>>('GET', '/admin/users'),
    approveHelp: (id: number) =>
      request<HelpRequestDetail>('POST', `/admin/help-requests/${id}/approve`),
    rejectHelp: (id: number, note: string) =>
      request<HelpRequestDetail>('POST', `/admin/help-requests/${id}/reject`, { note }),
    closeHelp: (id: number, note: string) =>
      request<HelpRequestDetail>('POST', `/admin/help-requests/${id}/close`, { note }),
    matches: () => request<Items<ChosenOffer>>('GET', '/admin/matches'),
    approveMatch: (offerId: number) =>
      request<HelpRequestDetail>('POST', `/admin/offers/${offerId}/approve`),
    rejectMatch: (offerId: number) =>
      request<HelpRequestDetail>('POST', `/admin/offers/${offerId}/reject`),
    approveInitiative: (id: number) =>
      request<InitiativeDetail>('POST', `/admin/initiatives/${id}/approve`),
    rejectInitiative: (id: number, note: string) =>
      request<InitiativeDetail>('POST', `/admin/initiatives/${id}/reject`, { note }),
    closeInitiative: (id: number, note: string) =>
      request<InitiativeDetail>('POST', `/admin/initiatives/${id}/close`, { note }),
    createMeasure: (input: StrategyMeasureInput) =>
      request<StrategyMeasure>('POST', '/admin/strategy', input),
    updateMeasure: (id: number, input: Partial<StrategyMeasureInput>) =>
      request<StrategyMeasure>('PATCH', `/admin/strategy/${id}`, input),
    deleteMeasure: (id: number) => request<void>('DELETE', `/admin/strategy/${id}`),
  },
}
