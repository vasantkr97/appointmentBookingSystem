import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

// Import routes
import { signup, login } from "./routes/auth";
import { createService } from "./routes/services";
import { createProject, getProjects, submitProposalForProject } from "./routes/projects";

// Import middleware
import { authenticate, requireRole } from "./middleware/authentication";

dotenv.config();

const PORT = process.env.PORT || 3000;

const app = express();

app.use(express.json());

app.use(cors({
    origin: ["*"]
}));

app.use(cookieParser());

app.post("/api/auth/signup", signup);
app.post("/api/auth/login", login);

app.post("/api/services", authenticate, requireRole("freelancer"), createService);

app.post("/api/projects", authenticate, requireRole("client"), createProject);
app.get("/api/projects", authenticate, getProjects);

app.post("/api/projects/:projectId/proposals", authenticate, requireRole("freelancer"), submitProposalForProject)

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});

export default app;