"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttendanceStartSchema = exports.AddStudentToClassSchema = exports.CreateClassSchema = exports.SigninSchema = exports.SignupSchema = void 0;
var zod_1 = require("zod");
exports.SignupSchema = zod_1.z.object({
    name: zod_1.z.string(),
    email: zod_1.z.email(),
    password: zod_1.z.string().min(6),
    role: zod_1.z.enum(["teacher", "student"])
});
exports.SigninSchema = zod_1.z.object({
    email: zod_1.z.email(),
    password: zod_1.z.string()
});
exports.CreateClassSchema = zod_1.z.object({
    className: zod_1.z.string()
});
exports.AddStudentToClassSchema = zod_1.z.object({
    studentId: zod_1.z.string()
});
exports.AttendanceStartSchema = zod_1.z.object({
    classId: zod_1.z.string(),
    studentId: zod_1.z.string().optional(),
    status: zod_1.z.enum(["present", "absent"]).optional()
});
