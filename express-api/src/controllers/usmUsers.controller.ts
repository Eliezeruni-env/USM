import { Request, Response } from 'express';
import prisma from '../utils/db';

export const getUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        projects: {
          include: {
            project: true,
          }
        }
      }
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createUser = async (req: Request, res: Response) => {
  const { email, firstName, lastName } = req.body;
  try {
    const localUser = await prisma.user.create({
      data: {
        email,
        firstName,
        lastName,
      }
    });

    res.status(201).json(localUser);
  } catch (error: any) {
    console.error('Error creating user:', error);
    res.status(400).json({ error: error.message || 'Error creating user' });
  }
};

export const assignProjectsToUser = async (req: Request, res: Response) => {
  const { id } = req.params; // local DB user ID
  const { projectIds } = req.body; // array of project UUIDs

  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Clear existing projects and set new ones
    await prisma.userProject.deleteMany({
      where: { userId: id }
    });

    if (projectIds && projectIds.length > 0) {
      const assignments = projectIds.map((projectId: string) => ({
        userId: id,
        projectId
      }));
      await prisma.userProject.createMany({ data: assignments });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id },
      include: { projects: { include: { project: true } } }
    });

    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Error assigning projects:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
