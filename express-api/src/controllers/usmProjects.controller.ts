import { Request, Response } from 'express';
import prisma from '../utils/db';

export const getProjects = async (req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany();
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createProject = async (req: Request, res: Response) => {
  const { name, domainUrl, type } = req.body;
  try {
    const project = await prisma.project.create({
      data: { name, domainUrl, type }
    });
    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(400).json({ error: 'Error creating project' });
  }
};
