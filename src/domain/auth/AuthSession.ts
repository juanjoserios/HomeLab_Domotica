export interface AuthenticatedUser {
  id: string
  email: string
  displayName: string
}

export interface AuthSession {
  user: AuthenticatedUser
  expiresAt: string
}

export interface LoginCredentials {
  email: string
  password: string
}
