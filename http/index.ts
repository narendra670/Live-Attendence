import express from "express";
import mongoose from "mongoose";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { CreateClassSchema, SigninSchema, SignupSchema, AttendanceStartSchema, AddStudentToClassSchema } from "./types.js";
import { ClassModel, UserModel, AttendanceModel } from "./model.js";
import { authMiddleware, teacherRoleMiddleware } from "./middleware.js";
import expressWs from "express-ws";
import { WebSocket } from "ws";
import dotenv from "dotenv";

dotenv.config();

interface ActiveSession {
    classId: string;
    startedAt: Date;
    attendance: Record<string, string>;
    studentIds: string[];
}

interface AuthenticatedWebSocket extends WebSocket {
    user?: {
        userId: string;
        role: string;
    };
    isAlive: boolean;
}

const app = express();
const wsInstance = expressWs(app);
const PORT = process.env.PORT || 3000;

let activeSession: ActiveSession | null = null;
let allWs: AuthenticatedWebSocket[] = [];

wsInstance.app.ws("/ws", (ws: any, req) => {
    ws.isAlive = true;

    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const token = url.searchParams.get("token");

    if (!token) {
        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unauthorized or invalid token" } }));
        ws.close();
        return;
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_PASSWORD!) as JwtPayload;
        ws.user = {
            userId: decoded.userId as string,
            role: decoded.role as string
        };
        if (!allWs.find(w => w === ws)) {
            allWs.push(ws);
        }
    } catch {
        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unauthorized or invalid token" } }));
        ws.close();
        return;
    }

    ws.on("message", async function (msg: any) {
        try {
            let parsed: any;
            try {
                parsed = JSON.parse(msg.toString());
            } catch {
                ws.send(JSON.stringify({ event: "ERROR", data: { message: "Invalid message format" } }));
                return;
            }

            const { event, data } = parsed;

            if (!event) {
                ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unknown event" } }));
                return;
            }

            switch (event) {
                case "ATTENDANCE_MARKED":
                    if (ws.user?.role !== "teacher") {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, teacher event only" } }));
                        return;
                    }
                    if (!activeSession) {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                        return;
                    }
                    activeSession.attendance[data.studentId] = data.status;
                    allWs.forEach(client => {
                        if (client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify({
                                event: "ATTENDANCE_MARKED",
                                data: { studentId: data.studentId, status: data.status }
                            }));
                        }
                    });
                    break;

                case "TODAY_SUMMARY":
                    if (ws.user?.role !== "teacher") {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, teacher event only" } }));
                        return;
                    }
                    if (!activeSession) {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                        return;
                    }
                    let present = 0, absent = 0;
                    Object.values(activeSession.attendance).forEach((s: any) => {
                        if (s === "present") present++;
                        else absent++;
                    });
                    allWs.forEach(client => {
                        if (client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify({
                                event: "TODAY_SUMMARY",
                                data: { present, absent, total: present + absent }
                            }));
                        }
                    });
                    break;

                case "MY_ATTENDANCE":
                    if (ws.user?.role !== "student") {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, student event only" } }));
                        return;
                    }
                    if (!activeSession) {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                        return;
                    }
                    const status = activeSession.attendance[ws.user.userId] || "not yet updated";
                    ws.send(JSON.stringify({ event: "MY_ATTENDANCE", data: { status } }));
                    break;

                case "DONE":
                    if (ws.user?.role !== "teacher") {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, teacher event only" } }));
                        return;
                    }
                    if (!activeSession) {
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                        return;
                    }
                    const attendance = activeSession.attendance;
                    activeSession.studentIds.forEach(studentId => {
                        if (!attendance[studentId]) {
                            attendance[studentId] = "absent";
                        }
                    });
                    const today = new Date().toISOString().split("T")[0];
                    const classObjectId = new mongoose.Types.ObjectId(activeSession.classId);
                    await AttendanceModel.findOneAndUpdate(
                        { classId: classObjectId, date: today, isActive: true },
                        { isActive: false, attendance },
                        { new: true }
                    );
                    let finalPresent = 0, finalAbsent = 0;
                    Object.values(attendance).forEach((s: any) => {
                        if (s === "present") finalPresent++;
                        else finalAbsent++;
                    });
                    const totalStudents = activeSession.studentIds.length;
                    allWs.forEach(client => {
                        if (client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify({
                                event: "DONE",
                                data: { message: "Attendance persisted", present: finalPresent, absent: finalAbsent, total: totalStudents }
                            }));
                        }
                    });
                    activeSession = null;
                    break;

                default:
                    ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unknown event" } }));
            }
        } catch (e) {
            ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unknown event" } }));
        }
    });

    ws.on("close", function () {
        allWs = allWs.filter(w => w !== ws);
    });

    ws.on("pong", function () {
        ws.isAlive = true;
    });
});

const pingInterval = setInterval(() => {
    allWs.forEach(ws => {
        if (!ws.isAlive) {
            ws.terminate();
            return;
        }
        ws.isAlive = false;
        ws.ping();
    });
}, 30000);

wsInstance.getWss().on("close", () => {
    clearInterval(pingInterval);
});

app.use(express.json());

//controller for signup

app.post("/auth/signup", async (req, res) => {
    const { success, data } = SignupSchema.safeParse(req.body);
    if (!success) {
        return res.status(400).json({
            success: false,
            error: "Invalid request schema",
        });
    }
    const user = await UserModel.findOne({ email: data.email });
    if (user) {
        return res.status(400).json({
            success: false,
            error: "Email already exists",
        });
    }
    const userDB = await UserModel.create({
        email: data.email,
        password: data.password,
        name: data.name,
        role: data.role
    });
    res.status(201).json({
        success: true,
        data: {
            _id: userDB._id,
            name: userDB.name,
            email: userDB.email,
            role: userDB.role
        }
    });
});


//controller for login
app.post("/auth/login", async (req, res) => {
    const { success, data } = SigninSchema.safeParse(req.body);
    if (!success) {
        return res.status(400).json({
            success: false,
            error: "Invalid request schema",
        });
    }
    const userDb = await UserModel.findOne({ email: data.email });
    if (!userDb || userDb.password !== data.password) {
        return res.status(400).json({
            success: false,
            error: "Invalid email or password",
        });
    }
    const token = jwt.sign({
        role: userDb.role,
        userId: userDb._id
    }, process.env.JWT_PASSWORD!);
    res.json({
        success: true,
        data: { token }
    });
});
//controller for fetching logged in user details
app.get("/auth/me", authMiddleware, async (req, res) => {
    const userDb = await UserModel.findOne({ _id: (req as any).userId });
    if (!userDb) {
        return res.status(404).json({ message: "User not found" });
    }
    res.json({
        success: true,
        data: {
            _id: userDb._id,
            name: userDb.name,
            email: userDb.email,
            role: userDb.role
        }
    });
});
//controller for creating class, only accessible to teachers
app.post("/class", authMiddleware, teacherRoleMiddleware, async (req, res) => {
    const { success, data } = CreateClassSchema.safeParse(req.body);
    if (!success) {
        return res.status(400).json({
            success: false,
            error: "Invalid request schema",
        });
    }
    const classDb = await ClassModel.create({
        className: data.className,
        teacherId: (req as any).userId
    });
    res.status(201).json({
        success: true,
        data: {
            _id: classDb._id,
            className: classDb.className,
            teacherId: classDb.teacherId,
            studentIds: []
        }
    });
});

//controller for adding student to class, only accessible to teachers and only for their classes
app.post("/class/:id/add-student", authMiddleware, teacherRoleMiddleware, async (req, res) => {
    const { success, data } = AddStudentToClassSchema.safeParse(req.body);
    if (!success) {
        return res.status(400).json({
            success: false,
            error: "Invalid request schema",
        });
    }
    const classDb: any = await ClassModel.findOne({ _id: req.params.id });
    if (!classDb) {
        return res.status(404).json({
            success: false,
            error: "Class not found",
        });
    }
    if (classDb.teacherId.toString() !== (req as any).userId) {
        return res.status(403).json({
            success: false,
            error: "Forbidden, not class teacher",
        });
    }
    const student = await UserModel.findOne({ _id: data.studentId, role: "student" });
    if (!student) {
        return res.status(404).json({
            success: false,
            error: "Student not found",
        });
    }
    if (!classDb.studentIds.map((s: any) => s.toString()).includes(data.studentId)) {
        classDb.studentIds.push(new mongoose.Types.ObjectId(data.studentId));
        await classDb.save();
    }
    res.json({
        success: true,
        data: {
            _id: classDb._id,
            className: classDb.className,
            teacherId: classDb.teacherId,
            studentIds: classDb.studentIds
        }
    });
});

//controller for fetching class details, accessible to teachers of the class  
app.get("/class/:id", authMiddleware, async (req, res) => {
    const classDb: any = await ClassModel.findOne({ _id: req.params.id });
    if (!classDb) {
        return res.status(404).json({
            success: false,
            error: "Class not found",
        });
    }
    if (classDb.teacherId.toString() !== (req as any).userId && !classDb.studentIds.map((s: any) => s.toString()).includes((req as any).userId)) {
        return res.status(403).json({
            success: false,
            error: "Forbidden, not class teacher",
        });
    }
    const students = await UserModel.find({ _id: { $in: classDb.studentIds } });
    return res.json({
        success: true,
        data: {
            _id: classDb._id,
            className: classDb.className,
            teacherId: classDb.teacherId,
            studentIds: classDb.studentIds,
            students: students.map((s: any) => ({
                _id: s._id,
                name: s.name,
                email: s.email
            }))
        }
    });
});

//controller for fetching all students, only accessible to teachers
app.get("/students", authMiddleware, teacherRoleMiddleware, async (req, res) => {
    const students = await UserModel.find({ role: "student" });
    res.json({
        success: true,
        data: students.map((user: any) => ({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }))
    });
});

//controller for fetching logged in student's attendance status for a class, only accessible to students 
app.get("/class/:id/my-attendance", authMiddleware, async (req, res) => {
    const classDb: any = await ClassModel.findOne({ _id: req.params.id });
    if (!classDb) {
        return res.status(404).json({
            success: false,
            error: "Class not found",
        });
    }
    const isTeacher = classDb.teacherId.toString() === (req as any).userId;
    const isStudent = classDb.studentIds.map((s: any) => s.toString()).includes((req as any).userId);

    if (isTeacher) {
        return res.status(403).json({
            success: false,
            error: "Forbidden, student access required",
        });
    }
    if (!isStudent) {
        return res.status(403).json({
            success: false,
            error: "Forbidden, not enrolled in class",
        });
    }

    const attendance = await AttendanceModel.findOne({
        classId: classDb._id,
        date: new Date().toISOString().split("T")[0]
    });

    let status = null;
    if (attendance) {
        const attendanceData = attendance.attendance instanceof Map
            ? Object.fromEntries(attendance.attendance)
            : attendance.attendance;
        status = attendanceData[(req as any).userId] || null;
    }

    res.json({
        success: true,
        data: {
            classId: classDb._id,
            status
        }
    });
});

//controller for starting attendance session, only accessible to teachers and only for their classes
app.post("/attendance/start", authMiddleware, teacherRoleMiddleware, async (req, res) => {
    const { success, data } = AttendanceStartSchema.safeParse(req.body);
    if (!success) {
        return res.status(400).json({
            success: false,
            error: "Invalid request schema",
        });
    }
    const classDb: any = await ClassModel.findOne({ _id: data.classId });
    if (!classDb) {
        return res.status(404).json({
            success: false,
            error: "Class not found",
        });
    }
    if (classDb.teacherId.toString() !== (req as any).userId) {
        return res.status(403).json({
            success: false,
            error: "Forbidden, not class teacher",
        });
    }
    activeSession = null;
    activeSession = {
        classId: classDb._id.toString(),
        startedAt: new Date(),
        attendance: {},
        studentIds: classDb.studentIds.map((s: any) => s.toString())
    };
    const today = new Date().toISOString().split("T")[0];
    await AttendanceModel.create({
        classId: classDb._id,
        date: today,
        isActive: true,
        attendance: {}
    });
    res.json({
        success: true,
        data: {
            classId: classDb._id,
            startedAt: activeSession.startedAt.toISOString()
        }
    });
});

//controller for resetting attendance session, only accessible to teachers and only for their classes, 
app.delete("/attendance/reset", authMiddleware, teacherRoleMiddleware, async (req, res) => {
    activeSession = null;
    res.json({ success: true });
});

//controller for stopping attendance session, only accessible to teachers and only for their classes, also persists attendance data to database
app.post("/attendance/stop", authMiddleware, teacherRoleMiddleware, async (req, res) => {
    if (!activeSession) {
        return res.status(400).json({
            success: false,
            error: "No active session",
        });
    }
    await AttendanceModel.findOneAndUpdate(
        { classId: activeSession.classId, isActive: true },
        { isActive: false }
    );
    activeSession = null;
    res.json({
        success: true,
        data: { message: "Attendance session stopped" }
    });
});

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.DATABASE_URL || "mongodb://localhost:27017/live-attendance");
        console.log("MongoDB connected");
    } catch (error) {
        console.error("MongoDB connection error:", error);
    }
};

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    connectDB();
});

export { activeSession, allWs };