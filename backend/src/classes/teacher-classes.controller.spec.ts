import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../auth/index.js';
import type { SanitizedUser } from '../users/index.js';
import { ClassesService } from './classes.service.js';
import { TeacherClassesController } from './teacher-classes.controller.js';

describe('TeacherClassesController', () => {
  let controller: TeacherClassesController;
  let classesService: {
    createClass: ReturnType<typeof vi.fn>;
    getTeacherClasses: ReturnType<typeof vi.fn>;
    getTeacherClassById: ReturnType<typeof vi.fn>;
    updateClass: ReturnType<typeof vi.fn>;
    deleteClass: ReturnType<typeof vi.fn>;
  };

  const teacherUser: SanitizedUser = {
    id: 2,
    email: 'teacher@catabloc.com',
    username: 'prof_cat',
    role: Role.TEACHER,
    isEmailVerified: true,
    xp: 0,
    streak: 0,
    level: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    classesService = {
      createClass: vi.fn(),
      getTeacherClasses: vi.fn(),
      getTeacherClassById: vi.fn(),
      updateClass: vi.fn(),
      deleteClass: vi.fn(),
    };

    controller = new TeacherClassesController(
      classesService as unknown as ClassesService,
    );
  });

  it('should delegate createClass to classesService', async () => {
    const dto = { name: 'Intro to Loops', description: 'Week 1' };
    const mockRes = { id: 1, ...dto };
    classesService.createClass.mockResolvedValue(mockRes);

    const result = await controller.createClass(teacherUser, dto);

    expect(classesService.createClass).toHaveBeenCalledWith(2, dto);
    expect(result).toBe(mockRes);
  });

  it('should delegate getTeacherClasses to classesService', async () => {
    const mockList = [{ id: 1, name: 'Intro to Loops' }];
    classesService.getTeacherClasses.mockResolvedValue(mockList);

    const result = await controller.getTeacherClasses(teacherUser);

    expect(classesService.getTeacherClasses).toHaveBeenCalledWith(2);
    expect(result).toBe(mockList);
  });

  it('should delegate getTeacherClassById to classesService', async () => {
    const mockDetail = { id: 1, name: 'Intro to Loops', students: [] };
    classesService.getTeacherClassById.mockResolvedValue(mockDetail);

    const result = await controller.getTeacherClassById(teacherUser, 1);

    expect(classesService.getTeacherClassById).toHaveBeenCalledWith(2, 1);
    expect(result).toBe(mockDetail);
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

  it('should restrict controller to TEACHER and ADMIN roles', () => {
    const roles = Reflect.getMetadata(ROLES_KEY, TeacherClassesController);
    expect(roles).toEqual([Role.TEACHER, Role.ADMIN]);
  });
});
