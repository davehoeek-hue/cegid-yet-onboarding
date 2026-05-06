import { unstable_noStore as noStore } from 'next/cache'
import { sql, db } from './index'

// ─── Requests ────────────────────────────────────────────────────────────────

export interface RequestRow {
  id: number
  company_name: string
  cif_vat: string
  person_type: 'J' | 'F'
  access_email: string
  billing_email: string
  address: string
  province: string
  postal_code: string
  signer_email: string
  signer_phone: string
  legal_rep_name: string
  legal_rep_dni: string
  legal_rep_address: string | null
  status: 'pendiente' | 'aprobada' | 'en_proceso' | 'completada' | 'error' | 'rechazada'
  error_step: number | null
  error_message: string | null
  rejection_reason: string | null
  approved_by: string | null
  approved_at: string | null
  cegid_company_id: string | null
  cegid_credential_id: string | null
  partner_id: number | null
  created_at: string
  updated_at: string
}

export interface RequestWithPartner extends RequestRow {
  partner_username: string | null
  partner_display_name: string | null
}

export interface ProcessLogRow {
  id: number
  request_id: number
  step: number
  step_name: string
  status: 'success' | 'error' | 'pending'
  message: string | null
  created_at: string
}

export interface CreateRequestInput {
  company_name: string
  cif_vat: string
  person_type: 'J' | 'F'
  access_email: string
  billing_email: string
  address: string
  province: string
  postal_code: string
  signer_email: string
  signer_phone: string
  legal_rep_name: string
  legal_rep_dni: string
  legal_rep_address?: string
  partner_id?: number | null
}

export async function createRequest(input: CreateRequestInput): Promise<RequestRow> {
  noStore()
  const result = await sql<RequestRow>`
    INSERT INTO requests (
      company_name, cif_vat, person_type, access_email, billing_email,
      address, province, postal_code, signer_email, signer_phone,
      legal_rep_name, legal_rep_dni, legal_rep_address, partner_id
    ) VALUES (
      ${input.company_name}, ${input.cif_vat}, ${input.person_type},
      ${input.access_email}, ${input.billing_email},
      ${input.address}, ${input.province}, ${input.postal_code},
      ${input.signer_email}, ${input.signer_phone},
      ${input.legal_rep_name}, ${input.legal_rep_dni},
      ${input.legal_rep_address ?? null}, ${input.partner_id ?? null}
    )
    RETURNING *
  `
  return result.rows[0]
}

export async function getRequests(): Promise<RequestWithPartner[]> {
  noStore()
  const result = await sql<RequestWithPartner>`
    SELECT r.*, p.username AS partner_username, p.display_name AS partner_display_name
    FROM requests r
    LEFT JOIN partners p ON r.partner_id = p.id
    ORDER BY r.created_at DESC
  `
  return result.rows
}

export async function getRequestById(id: number): Promise<RequestRow | undefined> {
  noStore()
  const result = await sql<RequestRow>`SELECT * FROM requests WHERE id = ${id}`
  return result.rows[0]
}

export async function getRequestWithPartner(id: number): Promise<RequestWithPartner | undefined> {
  noStore()
  const result = await sql<RequestWithPartner>`
    SELECT r.*, p.username AS partner_username, p.display_name AS partner_display_name
    FROM requests r
    LEFT JOIN partners p ON r.partner_id = p.id
    WHERE r.id = ${id}
  `
  return result.rows[0]
}

export async function updateRequestStatus(
  id: number,
  status: RequestRow['status'],
  extra?: Partial<Pick<RequestRow, 'error_step' | 'error_message' | 'approved_by' | 'approved_at' | 'rejection_reason' | 'cegid_company_id' | 'cegid_credential_id'>>
): Promise<void> {
  const now = `to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`
  const fields: string[] = [`status = $1`, `updated_at = ${now}`]
  const values: unknown[] = [status]

  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined) {
        values.push(v)
        fields.push(`${k} = $${values.length}`)
      }
    }
  }

  values.push(id)
  const query = `UPDATE requests SET ${fields.join(', ')} WHERE id = $${values.length}`

  const client = await db.connect()
  try {
    await client.query(query, values as string[])
  } finally {
    client.release()
  }
}

export async function createProcessLog(
  request_id: number,
  step: number,
  step_name: string,
  status: 'success' | 'error' | 'pending',
  message?: string
): Promise<void> {
  await sql`
    INSERT INTO process_logs (request_id, step, step_name, status, message)
    VALUES (${request_id}, ${step}, ${step_name}, ${status}, ${message ?? null})
  `
}

export async function getProcessLogs(request_id: number): Promise<ProcessLogRow[]> {
  noStore()
  const result = await sql<ProcessLogRow>`
    SELECT * FROM process_logs WHERE request_id = ${request_id} ORDER BY step ASC
  `
  return result.rows
}

// ─── Partners ─────────────────────────────────────────────────────────────────

export interface PartnerRow {
  id: number
  username: string
  password_hash: string
  display_name: string
  company_limit: number
  created_at: string
}

export interface PartnerStats extends Omit<PartnerRow, 'password_hash'> {
  completed_count: number
  remaining: number
}

export async function createPartner(
  username: string,
  password_hash: string,
  display_name: string,
  company_limit: number
): Promise<PartnerRow> {
  const result = await sql<PartnerRow>`
    INSERT INTO partners (username, password_hash, display_name, company_limit)
    VALUES (${username}, ${password_hash}, ${display_name}, ${company_limit})
    RETURNING *
  `
  return result.rows[0]
}

export async function getPartnerById(id: number): Promise<PartnerRow | undefined> {
  noStore()
  const result = await sql<PartnerRow>`SELECT * FROM partners WHERE id = ${id}`
  return result.rows[0]
}

export async function getPartnerByUsername(username: string): Promise<PartnerRow | undefined> {
  noStore()
  const result = await sql<PartnerRow>`SELECT * FROM partners WHERE username = ${username}`
  return result.rows[0]
}

export async function getPartnersWithStats(): Promise<PartnerStats[]> {
  noStore()
  const result = await sql<PartnerStats>`
    SELECT
      p.id, p.username, p.display_name, p.company_limit, p.created_at,
      COUNT(CASE WHEN r.status = 'completada' THEN 1 END)::integer AS completed_count,
      GREATEST(0, p.company_limit - COUNT(CASE WHEN r.status = 'completada' THEN 1 END)::integer) AS remaining
    FROM partners p
    LEFT JOIN requests r ON r.partner_id = p.id
    GROUP BY p.id
    ORDER BY p.created_at DESC
  `
  return result.rows
}

export async function getPartnerStats(partner_id: number): Promise<PartnerStats | undefined> {
  noStore()
  const result = await sql<PartnerStats>`
    SELECT
      p.id, p.username, p.display_name, p.company_limit, p.created_at,
      COUNT(CASE WHEN r.status = 'completada' THEN 1 END)::integer AS completed_count,
      GREATEST(0, p.company_limit - COUNT(CASE WHEN r.status = 'completada' THEN 1 END)::integer) AS remaining
    FROM partners p
    LEFT JOIN requests r ON r.partner_id = p.id
    WHERE p.id = ${partner_id}
    GROUP BY p.id
  `
  return result.rows[0]
}
