import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';
import { Role } from '@prisma/client';
import { TaskStatus } from './dto/index.js';
import type { SanitizedUser } from '../users/index.js';

describe('TasksController', () => {
  let controller: TasksController;
  let service: {
    getTaskDetails: ReturnType<typeof vi.fn>;
  };

  const mockUser: SanitizedUser = {
    id: 10,
    email: 'student@catabloc.com',
    username: 'code_cat',
    role: Role.STUDENT,
    isEmailVerified: true,
    xp: 150,
    streak: 3,
    level: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    service = {
      getTaskDetails: vi.fn(),
    };

    controller = new TasksController(service as unknown as TasksService);
  });

  describe('getTaskDetails', () => {
    it('should delegate to service.getTaskDetails with user id and task id', async () => {
      const mockDetail = {
        id: 1,
        title: 'Loops',
        description: null,
        classId: 100,
        className: 'Algorithms',
        weekNumber: 1,
        dueDate: null,
        isAssigned: true,
        assignedAt: null,
        totalLevels: 1,
        completedLevels: 1,
        completionPercentage: 100,
        status: TaskStatus.COMPLETED,
        levels: [],
      };
      service.getTaskDetails.mockResolvedValue(mockDetail);

      const result = await controller.getTaskDetails(mockUser, 1);

      expect(service.getTaskDetails).toHaveBeenCalledWith(10, 1);
      expect(result).toBe(mockDetail);
    });
  });
});
