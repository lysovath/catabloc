import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StudentDashboardService } from './student-dashboard.service.js';
import { ClassesService } from '../classes/classes.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { TaskStatus } from '../tasks/dto/index.js';

describe('StudentDashboardService', () => {
  let service: StudentDashboardService;
  let classesService: {
    getEnrolledClasses: ReturnType<typeof vi.fn>;
  };
  let tasksService: {
    getUpcomingTasks: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    classesService = {
      getEnrolledClasses: vi.fn(),
    };
    tasksService = {
      getUpcomingTasks: vi.fn(),
    };

    service = new StudentDashboardService(
      classesService as unknown as ClassesService,
      tasksService as unknown as TasksService,
    );
  });

  describe('getDashboard', () => {
    it('should aggregate enrolled classes and upcoming tasks', async () => {
      const mockClasses = [
        {
          id: 1,
          name: 'CS101',
          description: 'Intro to CS',
          teacher: { id: 2, username: 'teacher1' },
          totalTasksAssigned: 3,
          totalTasksCompleted: 1,
          completionPercentage: 33,
        },
      ];
      const mockUpcoming = [
        {
          id: 2,
          title: 'Upcoming Task',
          description: null,
          classId: 1,
          className: 'CS101',
          weekNumber: 2,
          dueDate: new Date(),
          totalLevels: 2,
          completedLevels: 1,
          completionPercentage: 50,
          status: TaskStatus.IN_PROGRESS,
        },
      ];

      classesService.getEnrolledClasses.mockResolvedValue(mockClasses);
      tasksService.getUpcomingTasks.mockResolvedValue(mockUpcoming);

      const result = await service.getDashboard(10);

      expect(classesService.getEnrolledClasses).toHaveBeenCalledWith(10);
      expect(tasksService.getUpcomingTasks).toHaveBeenCalledWith(10, 5);
      expect(result).toEqual({
        enrolledClasses: mockClasses,
        upcomingTasks: mockUpcoming,
      });
    });
  });

  describe('getUpcomingTasks', () => {
    it('should delegate to tasksService.getUpcomingTasks', async () => {
      const mockUpcoming = [
        {
          id: 5,
          title: 'Next Week Assignment',
          description: null,
          classId: 1,
          className: 'CS101',
          weekNumber: 3,
          dueDate: new Date(),
          totalLevels: 1,
          completedLevels: 0,
          completionPercentage: 0,
          status: TaskStatus.NOT_STARTED,
        },
      ];

      tasksService.getUpcomingTasks.mockResolvedValue(mockUpcoming);

      const result = await service.getUpcomingTasks(10, 5);

      expect(tasksService.getUpcomingTasks).toHaveBeenCalledWith(10, 5);
      expect(result).toBe(mockUpcoming);
    });
  });
});
