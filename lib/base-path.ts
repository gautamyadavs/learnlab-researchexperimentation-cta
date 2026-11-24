export const appBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export function withBasePath(path: string) {
  if (!path.startsWith('/')) {
    throw new Error('Application paths must start with a slash.')
  }

  return `${appBasePath}${path}`
}
