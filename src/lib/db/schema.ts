import { sql } from '@vercel/postgres'

export async function initSchema(): Promise<void> {
  await sql`
    CREATE TABLE IF NOT EXISTS partners (
      id          SERIAL PRIMARY KEY,
      username    TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name  TEXT NOT NULL,
      company_limit INTEGER NOT NULL DEFAULT 10,
      created_at  TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS requests (
      id               SERIAL PRIMARY KEY,
      company_name     TEXT NOT NULL,
      cif_vat          TEXT NOT NULL,
      person_type      TEXT NOT NULL CHECK(person_type IN ('J','F')),
      access_email     TEXT NOT NULL,
      billing_email    TEXT NOT NULL,
      address          TEXT NOT NULL,
      province         TEXT NOT NULL,
      postal_code      TEXT NOT NULL,
      signer_email     TEXT NOT NULL,
      signer_phone     TEXT NOT NULL,
      legal_rep_name   TEXT NOT NULL,
      legal_rep_dni    TEXT NOT NULL,
      legal_rep_address TEXT,
      status           TEXT NOT NULL DEFAULT 'pendiente'
        CHECK(status IN ('pendiente','aprobada','en_proceso','completada','error','rechazada')),
      error_step       INTEGER,
      error_message    TEXT,
      rejection_reason TEXT,
      approved_by      TEXT,
      approved_at      TEXT,
      cegid_company_id    TEXT,
      cegid_credential_id TEXT,
      partner_id       INTEGER REFERENCES partners(id),
      created_at       TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      updated_at       TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS process_logs (
      id         SERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES requests(id),
      step       INTEGER NOT NULL,
      step_name  TEXT NOT NULL,
      status     TEXT NOT NULL CHECK(status IN ('success','error','pending')),
      message    TEXT,
      created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    )
  `
}
