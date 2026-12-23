import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../auth/index.js';
import { TaskStatus, TaskStatusFilter } from '../tasks/dto/index.js';
import { TasksService } from '../tasks/tasks.service.js';
import type { SanitizedUser } from '../users/index.js';
import { ClassesController } from './classes.controller.js';
import { ClassesService } from './classes.service.js';

describe('ClassesController', () => {
  let controller: ClassesController;
  let classesService: {
    getEnrolledClasses: ReturnType<typeof vi.fn>;
    getClassDetails: ReturnType<typeof vi.fn>;
    createClass: ReturnType<typeof vi.fn>;
    getTeacherClasses: ReturnType<typeof vi.fn>;
    getTeacherClassById: ReturnType<typeof vi.fn>;
    updateClass: ReturnType<typeof vi.fn>;
    deleteClass: ReturnType<typeof vi.fn>;
  };
  let tasksService: {
    getClassTasks: ReturnType<typeof vi.fn>;
    getTeacherClassTasks: ReturnType<typeof vi.fn>;
    createTask: ReturnType<typeof vi.fn>;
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
    classesService = {
      getEnrolledClasses: vi.fn(),
      getClassDetails: vi.fn(),
      createClass: vi.fn(),
      getTeacherClasses: vi.fn(),
      getTeacherClassById: vi.fn(),
      updateClass: vi.fn(),
      deleteClass: vi.fn(),
    };
    tasksService = {
      getClassTasks: vi.fn(),
      getTeacherClassTasks: vi.fn(),
      createTask: vi.fn(),
    };

    controller = new ClassesController(
      classesService as unknown as ClassesService,
      tasksService as unknown as TasksService,
    );
  });

  describe('getClasses', () => {
    it('should dispatch STUDENT to getEnrolledClasses', async () => {
      const mockResult = [{ id: 100, name: 'Algorithms' }];
      classesService.getEnrolledClasses.mockResolvedValue(mockResult);

      const result = await controller.getClasses(studentUser);

      expect(classesService.getEnrolledClasses).toHaveBeenCalledWith(10);
      expect(classesService.getTeacherClasses).not.toHaveBeenCalled();
      expect(result).toBe(mockResult);
    });

    it('should dispatch TEACHER to getTeacherClasses', async () => {
      const mockResult = [{ id: 10, name: 'My Class' }];
      classesService.getTeacherClasses.mockResolvedValue(mockResult);

      const result = await controller.getClasses(teacherUser);

      expect(classesService.getTeacherClasses).toHaveBeenCalledWith(2);
      expect(classesService.getEnrolledClasses).not.toHaveBeenCalled();
      expect(result).toBe(mockResult);
    });

    it('should dispatch ADMIN to getTeacherClasses', async () => {
      const mockResult = [{ id: 11, name: 'Admin Class' }];
      classesService.getTeacherClasses.mockResolvedValue(mockResult);

      const result = await controller.getClasses(adminUser);

      expect(classesService.getTeacherClasses).toHaveBeenCalledWith(1);
      expect(classesService.getEnrolledClasses).not.toHaveBeenCalled();
      expect(result).toBe(mockResult);
    });
  });

  describe('getClassById', () => {
    it('should dispatch STUDENT to getClassDetails', async () => {
      const mockResult = { id: 100, name: 'Algorithms' };
      classesService.getClassDetails.mockResolvedValue(mockResult);

      const result = await controller.getClassById(studentUser, 100);

      expect(classesService.getClassDetails).toHaveBeenCalledWith(10, 100);
      expect(classesService.getTeacherClassById).not.toHaveBeenCalled();
      expect(result).toBe(mockResult);
    });

    it('should dispatch TEACHER to getTeacherClassById', async () => {
      const mockResult = { id: 10, name: 'My Class', students: [] };
      classesService.getTeacherClassById.mockResolvedValue(mockResult);

      const result = await controller.getClassById(teacherUser, 10);

      expect(classesService.getTeacherClassById).toHaveBeenCalledWith(2, 10);
      expect(classesService.getClassDetails).not.toHaveBeenCalled();
      expect(result).toBe(mockResult);
    });

    it('should dispatch ADMIN to getTeacherClassById', async () => {
      const mockResult = { id: 11, name: 'Admin Class', students: [] };
      classesService.getTeacherClassById.mockResolvedValue(mockResult);

      const result = await controller.getClassById(adminUser, 11);

      expect(classesService.getTeacherClassById).toHaveBeenCalledWith(1, 11);
      expect(classesService.getClassDetails).not.toHaveBeenCalled();
      expect(result).toBe(mockResult);
    });
  });

  describe('createTask', () => {
    it('should delegate createTask to tasksService with user id, role, classId, and dto', async () => {
      const dto = { title: 'Week 2: Loops', levels: [{ levelId: 10 }] };
      const mockRes = { id: 12, title: 'Week 2: Loops' };
      tasksService.createTask.mockResolvedValue(mockRes);

      const result = await controller.createTask(teacherUser, 100, dto);

      expect(tasksService.createTask).toHaveBeenCalledWith(
        2,
        Role.TEACHER,
        100,
        dto,
      );
      expect(result).toBe(mockRes);
    });
  });

  describe('getClassTasks', () => {
    it('should dispatch STUDENT to tasksService.getClassTasks with query filter', async () => {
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
      const result = await controller.getClassTasks(studentUser, 100, query);

      expect(tasksService.getClassTasks).toHaveBeenCalledWith(10, 100, query);
      expect(tasksService.getTeacherClassTasks).not.toHaveBeenCalled();
      expect(result).toBe(mockTasks);
    });

    it('should dispatch TEACHER and ADMIN to tasksService.getTeacherClassTasks', async () => {
      const mockTasks = [{ id: 1, title: 'Draft Loops', isAssigned: false }];
      tasksService.getTeacherClassTasks.mockResolvedValue(mockTasks);

      const teacherResult = await controller.getClassTasks(
        teacherUser,
        100,
        {},
      );
      expect(tasksService.getTeacherClassTasks).toHaveBeenCalledWith(
        2,
        Role.TEACHER,
        100,
      );
      expect(teacherResult).toBe(mockTasks);

      const adminResult = await controller.getClassTasks(adminUser, 100, {});
      expect(tasksService.getTeacherClassTasks).toHaveBeenCalledWith(
        1,
        Role.ADMIN,
        100,
      );
      expect(tasksService.getClassTasks).not.toHaveBeenCalled();
      expect(adminResult).toBe(mockTasks);
    });
  });

  describe('teacher CRUD mutations', () => {
    it('should delegate createClass to classesService', async () => {
      const dto = { name: 'Intro to Loops', description: 'Week 1' };
      const mockRes = { id: 1, ...dto };
      classesService.createClass.mockResolvedValue(mockRes);

      const result = await controller.createClass(teacherUser, dto);

      expect(classesService.createClass).toHaveBeenCalledWith(2, dto);
      expect(result).toBe(mockRes);
    });

    it('should delegate updateClass to classesService', async () => {
      const dto = { name: 'Updated Class' };
      const mockRes = { id: 1, name: 'Updated Class' };
      classesService.updateClass.mockResolvedValue(mockRes);

      const result = await controller.updateClass(teacherUser, 1, dto);

      expect(classesService.updateClass).toHaveBeenCalledWith(2, 1, dto);
      expect(result).toBe(mockRes);
    });

    it('should delegate deleteClass to classesService', async () => {
      const mockRes = { deleted: true, id: 1 };
      classesService.deleteClass.mockResolvedValue(mockRes);

      const result = await controller.deleteClass(teacherUser, 1);

      expect(classesService.deleteClass).toHaveBeenCalledWith(2, 1);
      expect(result).toBe(mockRes);
    });
  });

  describe('role metadata', () => {
    it('should configure expected @Roles metadata per endpoint', () => {
      const getRoles = (methodName: keyof ClassesController) => {
        const descriptor = Object.getOwnPropertyDescriptor(
          ClassesController.prototype,
          methodName,
        );
        return Reflect.getMetadata(ROLES_KEY, descriptor?.value);
      };

      expect(getRoles('getClasses')).toEqual([
        Role.STUDENT,
        Role.TEACHER,
        Role.ADMIN,
      ]);
      expect(getRoles('getClassById')).toEqual([
        Role.STUDENT,
        Role.TEACHER,
        Role.ADMIN,
      ]);
      expect(getRoles('createTask')).toEqual([Role.TEACHER, Role.ADMIN]);
      expect(getRoles('getClassTasks')).toEqual([
        Role.STUDENT,
        Role.TEACHER,
        Role.ADMIN,
      ]);
      expect(getRoles('createClass')).toEqual([Role.TEACHER, Role.ADMIN]);
      expect(getRoles('updateClass')).toEqual([Role.TEACHER, Role.ADMIN]);
      expect(getRoles('deleteClass')).toEqual([Role.TEACHER, Role.ADMIN]);
    });
  });
});
