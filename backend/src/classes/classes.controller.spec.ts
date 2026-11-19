import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ClassesController } from './classes.controller.js';
import { ClassesService } from './classes.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { Role } from '@prisma/client';
import { TaskStatus, TaskStatusFilter } from '../tasks/dto/index.js';
import type { SanitizedUser } from '../users/index.js';

describe('ClassesController', () => {
  let controller: ClassesController;
  let classesService: {
    getEnrolledClasses: ReturnType<typeof vi.fn>;
    getClassDetails: ReturnType<typeof vi.fn>;
  };
  let tasksService: {
    getClassTasks: ReturnType<typeof vi.fn>;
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
    classesService = {
      getEnrolledClasses: vi.fn(),
      getClassDetails: vi.fn(),
    };
    tasksService = {
      getClassTasks: vi.fn(),
    };

    controller = new ClassesController(
      classesService as unknown as ClassesService,
      tasksService as unknown as TasksService,
    );
  });

  describe('getEnrolledClasses', () => {
    it('should delegate to classesService.getEnrolledClasses with user id', async () => {
      const mockResult = [
        {
          id: 100,
          name: 'Algorithms',
          teacher: { id: 2, username: 'prof' },
          totalTasksAssigned: 5,
          totalTasksCompleted: 3,
          completionPercentage: 60,
        },
      ];
      classesService.getEnrolledClasses.mockResolvedValue(mockResult);

      const result = await controller.getEnrolledClasses(mockUser);

      expect(classesService.getEnrolledClasses).toHaveBeenCalledWith(10);
      expect(result).toBe(mockResult);
    });
  });

  describe('getClassDetails', () => {
    it('should delegate to classesService.getClassDetails with user id and class id', async () => {
      const mockResult = {
        id: 100,
        name: 'Algorithms',
        teacher: { id: 2, username: 'prof' },
        totalTasksAssigned: 5,
        totalTasksCompleted: 3,
        completionPercentage: 60,
        enrolledAt: new Date(),
      };
      classesService.getClassDetails.mockResolvedValue(mockResult);

      const result = await controller.getClassDetails(mockUser, 100);

      expect(classesService.getClassDetails).toHaveBeenCalledWith(10, 100);
      expect(result).toBe(mockResult);
    });
  });

  describe('getClassTasks', () => {
    it('should delegate to tasksService.getClassTasks with query filter', async () => {
      const mockTasks = [
        {
          id: 1,
          title: 'Loops',
          description: null,
          classId: 100,
          weekNumber: 1,
          dueDate: null,
          isAssigned: true,
          assignedAt: null,
          totalLevels: 3,
          completedLevels: 3,
          completionPercentage: 100,
          status: TaskStatus.COMPLETED,
        },
      ];
      tasksService.getClassTasks.mockResolvedValue(mockTasks);

      const query = { status: TaskStatusFilter.COMPLETED };
      const result = await controller.getClassTasks(mockUser, 100, query);

      expect(tasksService.getClassTasks).toHaveBeenCalledWith(10, 100, query);
      expect(result).toBe(mockTasks);
    });
  });
});
