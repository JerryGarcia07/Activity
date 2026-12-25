import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'El nombre completo es obligatorio.' })
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(120, 'El nombre no puede superar los 120 caracteres.'),
  email: z
    .string({ required_error: 'El correo electrónico es obligatorio.' })
    .trim()
    .toLowerCase()
    .email('Ingresa un correo electrónico válido.')
    .max(255, 'El correo electrónico es demasiado largo.'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria.' })
    .min(6, 'La contraseña debe tener al menos 6 caracteres.')
    .max(128, 'La contraseña no puede superar los 128 caracteres.'),
  rememberMe: z.boolean().optional(),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'El correo electrónico es obligatorio.' })
    .trim()
    .toLowerCase()
    .email('Ingresa un correo electrónico válido.'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria.' })
    .min(1, 'Ingresa tu contraseña.'),
  rememberMe: z.boolean().optional(),
});

export const googleAuthSchema = z.object({
  credential: z
    .string({ required_error: 'Falta el token de verificación de Google.' })
    .trim()
    .min(1, 'El token de verificación de Google es inválido.'),
  rememberMe: z.boolean().optional(),
});
