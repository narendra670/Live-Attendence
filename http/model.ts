import mongoose from "mongoose";
mongoose.connect(process.env.DATABASE_URL || "mongodb://localhost:27017/live-attendance");

const UserSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: String
})

const ClassSchema = new mongoose.Schema({
    className: String,
    teacherId: {
        type: mongoose.Types.ObjectId,
        ref: "user"
    },
    studentIds: [{
        type: mongoose.Types.ObjectId,
        ref: "user"
    }]
})

const AttendanceSchema = new mongoose.Schema({
    status: String,
    date: String,
    isActive: Boolean,
    attendance: {
        type: Map,
        of: String
    },
    classId: {
        type: mongoose.Types.ObjectId,
        ref: "Class"
    }
})

export const UserModel = mongoose.model("user", UserSchema) as any;
export const ClassModel = mongoose.model("Class", ClassSchema) as any;
export const AttendanceModel = mongoose.model("Attendance", AttendanceSchema) as any;