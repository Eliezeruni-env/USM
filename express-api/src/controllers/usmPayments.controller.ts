import { Request, Response } from 'express';
import prisma from '../utils/db';

export const getPayments = async (req: Request, res: Response) => {
  try {
    const payments = await prisma.payment.findMany({
      include: {
        user: true,
        project: true
      }
    });
    res.json(payments);
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createPayment = async (req: Request, res: Response) => {
  const { amount, status, method, dueDate, userId, projectId } = req.body;
  try {
    const payment = await prisma.payment.create({
      data: {
        amount,
        status,
        method,
        dueDate: dueDate ? new Date(dueDate) : null,
        userId,
        projectId
      }
    });
    res.status(201).json(payment);
  } catch (error) {
    console.error('Error creating payment:', error);
    res.status(400).json({ error: 'Error creating payment' });
  }
};
