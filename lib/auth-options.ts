export function googleEnabled() {
  // The approved production processor inventory uses HCII email/password auth.
  return process.env.NODE_ENV !== 'production' && !!(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim())
}
