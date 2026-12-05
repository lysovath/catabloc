import { Module } from '@nestjs/common';
import { ClassesController } from './classes.controller.js';
import { ClassInvitationsController } from './class-invitations.controller.js';
import { TeacherClassesController } from './teacher-classes.controller.js';
import { ClassesService } from './classes.service.js';
import { ClassInvitationsService } from './class-invitations.service.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule, TasksModule],
  controllers: [
    ClassInvitationsController,
    TeacherClassesController,
    ClassesController,
  ],
  providers: [ClassesService, ClassInvitationsService],
  exports: [ClassesService, ClassInvitationsService],
})
export class ClassesModule {}
