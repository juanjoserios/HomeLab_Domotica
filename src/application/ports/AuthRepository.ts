import type {
  AuthSession,
  LoginCredentials,
} from '../../domain/auth/AuthSession'

export interface AuthRepository {
  getSession(): Promise<AuthSession | null>

  login(credentials: LoginCredentials): Promise<AuthSession>

  logout(): Promise<void>
}
