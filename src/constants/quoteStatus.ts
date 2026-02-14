/**
 * State 1: Internal approval workflow
 *   - Normal user: can only move from 'draft' → 'sent'
 *   - Admin (or user with can_approve_quotes): can set pending_approval, changes_requested, approved, rejected
 *
 * State 2: Company state — the target company's decision on an approved quote
 *   - Admin sets this after sending to the customer company
 *   - When set to 'approved' → auto-create invoice
 */

export const QUOTE_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  PENDING_APPROVAL: 'pending_approval',
  CHANGES_REQUESTED: 'changes_requested',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;

export type QuoteStatus = (typeof QUOTE_STATUS)[keyof typeof QUOTE_STATUS];

export const COMPANY_STATE = {
  NONE: 'none',         // not yet sent to the company
  PENDING: 'pending',   // sent to company, waiting for response
  APPROVED: 'approved', // company accepted → converts to invoice
  REJECTED: 'rejected', // company rejected
} as const;

export type CompanyState = (typeof COMPANY_STATE)[keyof typeof COMPANY_STATE];

/** Statuses a normal user (non-admin) can set */
export const USER_ALLOWED_STATUSES: QuoteStatus[] = [QUOTE_STATUS.SENT];

/** Statuses only an admin / approver can set */
export const ADMIN_ALLOWED_STATUSES: QuoteStatus[] = [
  QUOTE_STATUS.PENDING_APPROVAL,
  QUOTE_STATUS.CHANGES_REQUESTED,
  QUOTE_STATUS.APPROVED,
  QUOTE_STATUS.REJECTED,
];

/** All valid status transitions */
export const STATUS_TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
  [QUOTE_STATUS.DRAFT]: [QUOTE_STATUS.SENT],
  [QUOTE_STATUS.SENT]: [QUOTE_STATUS.PENDING_APPROVAL, QUOTE_STATUS.DRAFT],
  [QUOTE_STATUS.PENDING_APPROVAL]: [
    QUOTE_STATUS.APPROVED,
    QUOTE_STATUS.REJECTED,
    QUOTE_STATUS.CHANGES_REQUESTED,
  ],
  [QUOTE_STATUS.CHANGES_REQUESTED]: [QUOTE_STATUS.SENT, QUOTE_STATUS.DRAFT],
  [QUOTE_STATUS.APPROVED]: [], // terminal for internal status
  [QUOTE_STATUS.REJECTED]: [QUOTE_STATUS.DRAFT], // can re-draft
};

/** All statuses as an array (for admin dropdown) */
export const ALL_STATUSES: QuoteStatus[] = Object.values(QUOTE_STATUS);

/**
 * Get allowed next statuses based on current status and user role.
 *
 * - Admin can change to ANY status (except the current one).
 * - Normal user can only follow the transition map and only to USER_ALLOWED_STATUSES.
 */
export function getAllowedNextStatuses(
  currentStatus: QuoteStatus,
  isAdmin: boolean
): QuoteStatus[] {
  if (isAdmin) {
    // Admin can set any status except the current one
    return ALL_STATUSES.filter((s) => s !== currentStatus);
  }
  // Normal user: follow transition map, restricted to USER_ALLOWED_STATUSES
  const possibleNext = STATUS_TRANSITIONS[currentStatus] ?? [];
  return possibleNext.filter((s) => USER_ALLOWED_STATUSES.includes(s));
}

/** Admin-only company states that can be set (excluding 'none' which is default) */
export const COMPANY_STATE_OPTIONS: CompanyState[] = [
  COMPANY_STATE.PENDING,
  COMPANY_STATE.APPROVED,
  COMPANY_STATE.REJECTED,
];
