// @ts-ignore
import { PrismaClient } from '@prisma/client';

const prisma: any = typeof PrismaClient === 'function' ? new PrismaClient() : {};

export default prisma;
