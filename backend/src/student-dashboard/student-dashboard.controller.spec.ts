import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StudentDashboardController } from './student-dashboard.controller.js';
import { StudentDashboardService } from './student-dashboard.service.js';
import { Role } from '@prisma/client';
import { TaskStatus } from '../tasks/dto/index.js';
import type { SanitizedUser } from '../users/index.js';

describe('StudentDashboardController', () => {
  let controller: StudentDashboardController;
  let service: {
    getDashboard: ReturnType<typeof vi.fn>;
    getUpcomingTasks: ReturnType<typeof vi.fn>;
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
      getDashboard: vi.fn(),
      getUpcomingTasks: vi.fn(),
    };

    controller = new StudentDashboardController(
      service as unknown as StudentDashboardService,
    );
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

  describe('getUpcomingTasks', () => {
    it('should delegate to service.getUpcomingTasks with user id', async () => {
      const mockResult = [
        {
          id: 1,
          title: 'Upcoming Loops',
          description: null,
          classId: 100,
          className: 'Algorithms',
          weekNumber: 1,
          dueDate: new Date(),
          totalLevels: 2,
          completedLevels: 0,
          completionPercentage: 0,
          status: TaskStatus.NOT_STARTED,
        },
      ];
      service.getUpcomingTasks.mockResolvedValue(mockResult);

      const result = await controller.getUpcomingTasks(mockUser);

      expect(service.getUpcomingTasks).toHaveBeenCalledWith(10);
      expect(result).toBe(mockResult);
    });
  });
});
