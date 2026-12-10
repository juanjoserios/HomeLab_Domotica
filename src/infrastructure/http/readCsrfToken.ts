export function readCsrfToken(): string | null {
  if (typeof document === 'undefined') {
    return null
  }

  const cookieNames = [
    '__Host-homelab_csrf',
    'homelab_csrf',
  ]

  for (const name of cookieNames) {
    const prefix = `${name}=`

    const cookie = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix))

    if (cookie) {
      const value = cookie.slice(prefix.length)

      try {
        return decodeURIComponent(value)
      } catch {
        return value
      }
    }
  }

  return null
}
