import { z } from 'zod';
export const SignupSchema = z.object({
    name: z.string(),
    email: z.email(),
    password: z.string().min(6),
    role: z.enum(["teacher", "student"])
})

export const SigninSchema = z.object({
    email: z.email(),
    password: z.string()
})

export const CreateClassSchema = z.object({
    className: z.string()
})

export const AddStudentToClassSchema = z.object({
    studentId: z.string()

})

export const AttendanceStartSchema = z.object({
    classId: z.string(),
    studentId: z.string().optional(),
    status: z.enum(["present", "absent"]).optional()
})