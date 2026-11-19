import { Injectable } from '@nestjs/common';
import { ClassesService } from '../classes/classes.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import {
  StudentDashboardResponseDto,
  UpcomingTaskDto,
} from './dto/index.js';

@Injectable()
export class StudentDashboardService {
  constructor(
    private readonly classesService: ClassesService,
    private readonly tasksService: TasksService,
  ) {}

  /**
   * Get main student dashboard: aggregated enrolled classes and upcoming tasks
   */
  async getDashboard(studentId: number): Promise<StudentDashboardResponseDto> {
    const [enrolledClasses, upcomingTasks] = await Promise.all([
      this.classesService.getEnrolledClasses(studentId),
      this.tasksService.getUpcomingTasks(studentId, 5),
    ]);

    return {
      enrolledClasses,
      upcomingTasks,
    };
  }

  /**
   * Get dedicated list of upcoming deadline-driven tasks across all enrolled classes
   */
  async getUpcomingTasks(
    studentId: number,
    limit = 5,
  ): Promise<UpcomingTaskDto[]> {
    return this.tasksService.getUpcomingTasks(studentId, limit);
  }
}
