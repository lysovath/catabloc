import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StudentDashboardController } from './student-dashboard.controller.js';
import { StudentDashboardService } from './student-dashboard.service.js';
import { Role } from '@prisma/client';
import { TaskStatus, TaskStatusFilter } from './dto/index.js';
import type { SanitizedUser } from '../users/index.js';

describe('StudentDashboardController', () => {
  let controller: StudentDashboardController;
  let service: {
    getDashboard: ReturnType<typeof vi.fn>;
    getClassDetails: ReturnType<typeof vi.fn>;
    getClassTasks: ReturnType<typeof vi.fn>;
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

  beforeEach(async () => {
    service = {
      getDashboard: vi.fn(),
      getClassDetails: vi.fn(),
      getClassTasks: vi.fn(),
      getTaskDetails: vi.fn(),
    };

    controller = new StudentDashboardController(service as any);
  });

  describe('getDashboard', () => {
    it('should delegate to service.getDashboard with user id', async () => {
      const mockResult = {
        enrolledClasses: [],
        upcomingTasks: [],
      };
      service.getDashboard.mockResolvedValue(mockResult);

      const result = await controller.getDashboard(mockUser);

      expect(service.getDashboard).toHaveBeenCalledWith(10);
      expect(result).toBe(mockResult);
    });
  });

  describe('getClassDetails', () => {
    it('should delegate to service.getClassDetails with user id and class id', async () => {
      const mockResult = {
        id: 100,
        name: 'Algorithms',
        teacher: { id: 2, username: 'prof' },
        totalTasksAssigned: 5,
        totalTasksCompleted: 3,
        completionPercentage: 60,
        enrolledAt: new Date(),
      };
      service.getClassDetails.mockResolvedValue(mockResult);

      const result = await controller.getClassDetails(mockUser, 100);

      expect(service.getClassDetails).toHaveBeenCalledWith(10, 100);
      expect(result).toBe(mockResult);
    });
  });

  describe('getClassTasks', () => {
    it('should delegate to service.getClassTasks with query filter', async () => {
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
      service.getClassTasks.mockResolvedValue(mockTasks);

      const query = { status: TaskStatusFilter.COMPLETED };
      const result = await controller.getClassTasks(mockUser, 100, query);

      expect(service.getClassTasks).toHaveBeenCalledWith(10, 100, query);
      expect(result).toBe(mockTasks);
    });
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
