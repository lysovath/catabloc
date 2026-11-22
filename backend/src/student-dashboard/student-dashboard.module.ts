import { Module } from '@nestjs/common';
import { StudentDashboardController } from './student-dashboard.controller.js';
import { StudentDashboardService } from './student-dashboard.service.js';
import { ClassesModule } from '../classes/classes.module.js';
import { TasksModule } from '../tasks/tasks.module.js';

@Module({
  imports: [ClassesModule, TasksModule],
  controllers: [StudentDashboardController],
  providers: [StudentDashboardService],
  exports: [StudentDashboardService],
})
export class StudentDashboardModule {}
