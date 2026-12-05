import { createContext } from 'react'

import type {
  AuthenticatedUser,
  LoginCredentials,
} from '../../domain/auth/AuthSession'

export type AuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'unavailable'

export interface AuthContextValue {
  status: AuthStatus
  user: AuthenticatedUser | null
  expiresAt: string | null
  error: string | null
  isLoggingOut: boolean

  login(credentials: LoginCredentials): Promise<void>
  logout(): Promise<void>
  retrySession(): Promise<void>
  clearError(): void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
