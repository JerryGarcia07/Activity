import { z } from 'zod';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const DATA_URL_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

function isValidImageMagicBytes(buffer: Buffer, mimeSubtype: string): boolean {
  if (buffer.length < 12) return false;

  if (mimeSubtype === 'jpeg' || mimeSubtype === 'jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeSubtype === 'png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimeSubtype === 'webp') {
    const riff = buffer.subarray(0, 4).toString('ascii');
    const webp = buffer.subarray(8, 12).toString('ascii');
    return riff === 'RIFF' && webp === 'WEBP';
  }

  return false;
}

export function validateAvatarDataUrl(dataUrl: string): string {
  const trimmed = dataUrl.trim();
  const match = DATA_URL_REGEX.exec(trimmed);
  if (!match) {
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ['dataUrl'],
        message: 'Formato de imagen no válido. Usa JPG, PNG o WebP.',
      },
    ]);
  }

  const subtype = match[1].toLowerCase();
  const base64Body = match[2];
  const buffer = Buffer.from(base64Body, 'base64');

  if (buffer.length === 0) {
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ['dataUrl'],
        message: 'La imagen está vacía o dañada.',
      },
    ]);
  }

  if (buffer.length > MAX_AVATAR_BYTES) {
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ['dataUrl'],
        message: 'La imagen supera los 2 MB permitidos.',
      },
    ]);
  }

  if (!isValidImageMagicBytes(buffer, subtype)) {
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ['dataUrl'],
        message: 'El archivo seleccionado no es una imagen JPG, PNG o WebP válida.',
      },
    ]);
  }

  return trimmed;
}

const avatarValueSchema = z
  .union([z.string(), z.null()])
  .optional()
  .superRefine((val, ctx) => {
    if (val === undefined || val === null) return;
    const trimmed = val.trim();
    if (trimmed === '') return;
    if (trimmed.startsWith('data:')) {
      try {
        validateAvatarDataUrl(trimmed);
      } catch (err) {
        const message =
          err instanceof z.ZodError
            ? err.errors[0]?.message || 'Imagen no válida.'
            : 'Imagen no válida.';
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message,
        });
      }
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'La URL del avatar debe usar http o https.',
        });
      }
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La URL del avatar no es válida.',
      });
    }
  });

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(120, 'El nombre no puede superar los 120 caracteres.')
      .optional(),
    avatarUrl: avatarValueSchema,
    avatar_url: avatarValueSchema,
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.avatarUrl !== undefined ||
      data.avatar_url !== undefined,
    {
      message: 'Debes indicar al menos un campo para actualizar.',
    }
  );

export const uploadAvatarSchema = z.object({
  dataUrl: z
    .string({ required_error: 'Debes seleccionar una imagen.' })
    .trim()
    .min(1, 'Debes seleccionar una imagen.'),
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ required_error: 'Ingresa tu contraseña actual.' })
    .min(1, 'Ingresa tu contraseña actual.'),
  newPassword: z
    .string({ required_error: 'Ingresa la nueva contraseña.' })
    .min(6, 'La nueva contraseña debe tener al menos 6 caracteres.')
    .max(128, 'La nueva contraseña no puede superar los 128 caracteres.'),
});

export { MAX_AVATAR_BYTES };
