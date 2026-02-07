import type { Response } from "express";
import { createProjectSchema, submitProposalForProjectSchema } from "../utils/zod";
import { handleError } from "../utils/errors";
import { prisma } from "../db";
import type { AuthRequest } from "../middleware/authentication";

export const createProject = async (req: AuthRequest, res: Response) => {
    const validate = createProjectSchema.safeParse(req.body);

    if (!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        });
    }

    const { title, description, category, budgetMin, budgetMax, deadline, requiredSkills } = validate.data;
    const userId = req.user?.userId;

    if (!userId) {
        return res.status(401).json({
            success: false,
            data: null,
            error: "UNAUTHORIZED"
        });
    }

    const deadlineDate = new Date(deadline);
    if (deadlineDate <= new Date()) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        });
    }

    try {
        const newProject = await prisma.project.create({
            data: {
                client_id: userId,
                title,
                description,
                category,
                budget_min: budgetMin,
                budget_max: budgetMax,
                deadline: deadlineDate,
                status: "open",
                required_skills: requiredSkills
            }
        });

        return res.status(201).json({
            success: true,
            data: {
                id: newProject.id,
                clientId: newProject.client_id,
                title: newProject.title,
                description: newProject.description,
                category: newProject.category,
                budgetMin: Number(newProject.budget_min),
                budgetMax: Number(newProject.budget_max),
                deadline: newProject.deadline.toISOString().split('T')[0],
                status: newProject.status,
                requiredSkills: newProject.required_skills,
                createdAt: newProject.created_at.toISOString()
            },
            error: null
        });

    } catch (error) {
        return handleError(res, error);
    }
};

export const getProjects = async (req: AuthRequest, res: Response) => {
    const userId = req.user?.userId;

    if (!userId) {
        return res.status(401).json({
            success: false,
            data: null,
            error: "UNAUTHORIZED"
        });
    }

    try {
        const { category, minBudget, maxBudget, status, skills } = req.query;

        const where: any = {};

        if (status) {
            where.status = status as string;
        } else {
            where.status = "open";
        }

        if (category) {
            where.category = {
                mode: 'insensitive'
            };
        }

        if (minBudget) {
            where.budget_max = {
                gte: Number(minBudget)
            };
        }

        if (maxBudget) {
            where.budget_min = {
                lte: Number(maxBudget)
            };
        }

        const projects = await prisma.project.findMany({
            where,
            include: {
                client: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                proposals: true
            },
        });

        let filteredProjects = projects;

        //some time needed with syntax
        if (skills) {
            const skillsArray = (skills as string).split(',').map(s => s.trim().toLowerCase());
            filteredProjects = projects.filter(project => {
            const projectSkills = (project.required_skills as string[]).map(s => s.toLowerCase());
                return skillsArray.some(skill => projectSkills.includes(skill));
            });
        }

        const result = filteredProjects.map(project => ({
            id: project.id,
            clientId: project.client_id,
            clientName: project.client.name,
            title: project.title,
            description: project.description,
            category: project.category,
            budgetMin: Number(project.budget_min),
            budgetMax: Number(project.budget_max),
            deadline: project.deadline.toISOString().split('T')[0],
            status: project.status,
            requiredSkills: project.required_skills,
            createdAt: project.created_at.toISOString(),
            proposalCount: project.proposals.length
        }));

        return res.status(200).json({
            success: true,
            data: result,
            error: null
        });

    } catch (error) {
        return handleError(res, error);
    }
};


export const submitProposalForProject = async (req: AuthRequest, res: Response) => {
    const validate = submitProposalForProjectSchema.safeParse(req.body);
    const { projectId } = req.params as { projectId: string }
    const  userId  = req.user?.userId

    if (!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        })
    }

    if (!userId) {
        return res.status(401).json({
            success: false,
            data: null,
            error: "UNAUTHORIZED"
        })
    }

    try {
        const { coverLetter, proposedPrice, estimatedDuration } = validate.data;

        const project = await prisma.project.findFirst({
            where: {
                id: projectId
            },
            include: {
                proposals: {
                    select: {
                        freelancer_id: true
                    }
                }
            }
        })

        if (!project) {
            throw new Error("PROJECT_NOT_FOUND")
        }

        if (project.status !== "open") {
            throw new Error("PROJECT_NOT_OPEN")
        }

        if (project.proposals.some(p => p.freelancer_id === userId)) {
            throw new Error("PROPOSAL_ALREADY_EXISTS")
        }

        const proposal = await prisma.proposal.create({
            data: {
                project_id: projectId,
                freelancer_id: userId,
                cover_letter: coverLetter,
                proposed_price: proposedPrice,
                estimated_duration: estimatedDuration,
                status: "pending"
            }
        })

        return res.status(201).json({
            success: true,
            data: {
                id: proposal.id,
                projectId: proposal.project_id,
                freelancerId: proposal.freelancer_id,
                coverLetter: proposal.cover_letter,
                proposedPrice: proposal.proposed_price,
                estimatedDuration: proposal.estimated_duration,
                status: proposal.status,
                submittedAt: proposal.submitted_at
            },
            error: null
        })

    } catch(error: any) {
        return handleError(res, error)
    }
}