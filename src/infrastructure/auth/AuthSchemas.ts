import { z } from 'zod'

const authenticatedUserSchema = z.object({
  id: z.uuid(),
  email: z.email().max(254),
  displayName: z.string()
    .min(1)
    .max(120)
    .refine(
      (value) => value.trim().length > 0,
      'El nombre visible no puede estar vacío.',
    ),
}).strict()

export const authSessionResponseSchema = z.object({
  user: authenticatedUserSchema,
  expiresAt: z.iso.datetime(),
}).strict()
