import { Module } from '@nestjs/common';
import { StudentDashboardController } from './student-dashboard.controller.js';
import { StudentDashboardService } from './student-dashboard.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [StudentDashboardController],
  providers: [StudentDashboardService],
  exports: [StudentDashboardService],
})
export class StudentDashboardModule {}
