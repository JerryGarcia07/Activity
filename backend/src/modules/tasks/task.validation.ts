import { z } from 'zod';
import { isValidIsoDate } from './task.domain';

export const uuidParamSchema = z.object({
  id: z.string().uuid('El identificador de la tarea no es un UUID válido.'),
});

export const scheduleIdParamSchema = z.object({
  scheduleId: z
    .string()
    .uuid('El identificador de la programación no es un UUID válido.'),
});

const nullableDescriptionSchema = z
  .string()
  .max(2000, 'La descripción no puede superar los 2000 caracteres.')
  .transform((val) => {
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .nullable()
  .optional();

// Normaliza cadenas vacías "" a null para que fecha y horarios sean genuinamente opcionales
const optionalScheduleFieldSchema = z
  .string()
  .transform((val) => {
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .nullable()
  .optional();

const nullableScheduleFieldSchema = z
  .string()
  .transform((val) => {
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .nullable();

const taskTypeSchema = z.enum(['single', 'reusable'], {
  errorMap: () => ({
    message: 'El tipo de tarea debe ser "single" o "reusable".',
  }),
});

const taskStatusSchema = z.enum(['pending', 'completed'], {
  errorMap: () => ({
    message: 'El estado debe ser "pending" o "completed".',
  }),
});

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'El color debe tener formato hexadecimal #RRGGBB.')
  .transform((val) => val.toUpperCase())
  .nullable()
  .optional();

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'El título de la tarea es obligatorio.' })
    .trim()
    .min(1, 'El título de la tarea no puede estar vacío.')
    .max(200, 'El título no puede superar los 200 caracteres.'),
  description: nullableDescriptionSchema,
  taskType: taskTypeSchema.optional(),
  color: hexColorSchema,
  scheduledDate: optionalScheduleFieldSchema,
  startTime: optionalScheduleFieldSchema,
  endTime: optionalScheduleFieldSchema,
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'El título de la tarea no puede estar vacío.')
      .max(200, 'El título no puede superar los 200 caracteres.')
      .optional(),
    description: nullableDescriptionSchema,
    taskType: taskTypeSchema.optional(),
    color: hexColorSchema,
    status: taskStatusSchema.optional(),
    scheduledDate: optionalScheduleFieldSchema,
    startTime: optionalScheduleFieldSchema,
    endTime: optionalScheduleFieldSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar.',
  });

export const scheduleTaskSchema = z.object({
  scheduledDate: nullableScheduleFieldSchema,
  startTime: nullableScheduleFieldSchema,
  endTime: nullableScheduleFieldSchema,
});

export const createScheduleInstanceSchema = z.object({
  scheduledDate: z
    .string({ required_error: 'La fecha programada es obligatoria.' })
    .trim()
    .min(1, 'La fecha programada es obligatoria.'),
  startTime: z
    .string({ required_error: 'La hora de inicio es obligatoria.' })
    .trim()
    .min(1, 'La hora de inicio es obligatoria.'),
  endTime: z
    .string({ required_error: 'La hora de finalización es obligatoria.' })
    .trim()
    .min(1, 'La hora de finalización es obligatoria.'),
  status: taskStatusSchema.optional(),
});

export const updateScheduleInstanceSchema = z
  .object({
    scheduledDate: z.string().trim().min(1).optional(),
    startTime: z.string().trim().min(1).optional(),
    endTime: z.string().trim().min(1).optional(),
    status: taskStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe proporcionar al menos un campo para actualizar la programación.',
  });

export const updateStatusSchema = z.object({
  status: taskStatusSchema,
});

export const taskFiltersSchema = z.object({
  status: taskStatusSchema.optional(),
  taskType: taskTypeSchema.optional(),
  scheduled: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  startDate: z
    .string()
    .refine(isValidIsoDate, 'startDate debe tener formato YYYY-MM-DD válido.')
    .optional(),
  endDate: z
    .string()
    .refine(isValidIsoDate, 'endDate debe tener formato YYYY-MM-DD válido.')
    .optional(),
});

export const scheduleFiltersSchema = z.object({
  status: taskStatusSchema.optional(),
  taskId: z.string().uuid('taskId debe ser un UUID válido.').optional(),
  startDate: z
    .string()
    .refine(isValidIsoDate, 'startDate debe tener formato YYYY-MM-DD válido.')
    .optional(),
  endDate: z
    .string()
    .refine(isValidIsoDate, 'endDate debe tener formato YYYY-MM-DD válido.')
    .optional(),
});
