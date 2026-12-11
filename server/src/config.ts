function required(name: string): string {
  const value = process.env[name]?.trim()
  if (value) return value
  console.error(`${name} is not set. For local development, copy server/.env.example to server/.env.`)
  process.exit(1)
}

/// Without it anyone could sign their own admin token, so the server refuses to start.
export const JWT_SECRET = required('JWT_SECRET')
