import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../auth/index.js';
import { TaskStatus } from './dto/index.js';
import type { SanitizedUser } from '../users/index.js';

describe('TasksController', () => {
  let controller: TasksController;
  let service: {
    getTaskDetails: ReturnType<typeof vi.fn>;
    getTeacherTaskById: ReturnType<typeof vi.fn>;
    updateTask: ReturnType<typeof vi.fn>;
    deleteTask: ReturnType<typeof vi.fn>;
  };

  const studentUser: SanitizedUser = {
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

  const teacherUser: SanitizedUser = {
    ...studentUser,
    id: 2,
    email: 'teacher@catabloc.com',
    username: 'prof_cat',
    role: Role.TEACHER,
  };

  const adminUser: SanitizedUser = {
    ...studentUser,
    id: 1,
    email: 'admin@catabloc.com',
    username: 'admin_cat',
    role: Role.ADMIN,
  };

  beforeEach(() => {
    service = {
      getTaskDetails: vi.fn(),
      getTeacherTaskById: vi.fn(),
      updateTask: vi.fn(),
      deleteTask: vi.fn(),
    };

    controller = new TasksController(service as unknown as TasksService);
  });

  describe('getTaskDetails', () => {
    it('should dispatch STUDENT to service.getTaskDetails', async () => {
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

      const result = await controller.getTaskDetails(studentUser, 1);

      expect(service.getTaskDetails).toHaveBeenCalledWith(10, 1);
      expect(service.getTeacherTaskById).not.toHaveBeenCalled();
      expect(result).toBe(mockDetail);
    });

    it('should dispatch TEACHER and ADMIN to service.getTeacherTaskById', async () => {
      const mockDetail = {
        id: 1,
        title: 'Draft Loops',
        classId: 100,
        isAssigned: false,
        levels: [],
      };
      service.getTeacherTaskById.mockResolvedValue(mockDetail);

      const teacherResult = await controller.getTaskDetails(teacherUser, 1);
      expect(service.getTeacherTaskById).toHaveBeenCalledWith(
        2,
        Role.TEACHER,
        1,
      );
      expect(teacherResult).toBe(mockDetail);

      const adminResult = await controller.getTaskDetails(adminUser, 1);
      expect(service.getTeacherTaskById).toHaveBeenCalledWith(1, Role.ADMIN, 1);
      expect(service.getTaskDetails).not.toHaveBeenCalled();
      expect(adminResult).toBe(mockDetail);
    });
  });

  describe('updateTask', () => {
    it('should delegate to service.updateTask', async () => {
      const dto = { title: 'Updated Loops', isAssigned: true };
      const mockRes = { id: 1, title: 'Updated Loops', isAssigned: true };
      service.updateTask.mockResolvedValue(mockRes);

      const result = await controller.updateTask(teacherUser, 1, dto);

      expect(service.updateTask).toHaveBeenCalledWith(2, Role.TEACHER, 1, dto);
      expect(result).toBe(mockRes);
    });
  });

  describe('deleteTask', () => {
    it('should delegate to service.deleteTask', async () => {
      const mockRes = { deleted: true, id: 1 };
      service.deleteTask.mockResolvedValue(mockRes);

      const result = await controller.deleteTask(teacherUser, 1);

      expect(service.deleteTask).toHaveBeenCalledWith(2, Role.TEACHER, 1);
      expect(result).toBe(mockRes);
    });
  });

  describe('role metadata', () => {
    it('should configure expected @Roles metadata per endpoint', () => {
      const getRoles = (methodName: keyof TasksController) => {
        const descriptor = Object.getOwnPropertyDescriptor(
          TasksController.prototype,
          methodName,
        );
        return Reflect.getMetadata(ROLES_KEY, descriptor?.value);
      };

      expect(getRoles('getTaskDetails')).toEqual([
        Role.STUDENT,
        Role.TEACHER,
        Role.ADMIN,
      ]);
      expect(getRoles('updateTask')).toEqual([Role.TEACHER, Role.ADMIN]);
      expect(getRoles('deleteTask')).toEqual([Role.TEACHER, Role.ADMIN]);
    });
  });
});
