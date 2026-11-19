import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ObserveModule } from './observe.js';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/index.js';
import { UsersModule } from './users/index.js';
import { MailModule } from './mail/index.js';
import { AuthModule } from './auth/index.js';
import { LevelsModule } from './levels/index.js';
import { AiModule } from './ai/index.js';
import { TasksModule } from './tasks/index.js';
import { ClassesModule } from './classes/index.js';
import { StudentDashboardModule } from './student-dashboard/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 20,
      },
    ]),
    ObserveModule.forRoot({
      serviceId:
        process.env.SERVICE_ID ??
        process.env.OBSERVE_SERVICE_ID ??
        'catabloc-backend',
      appKey: process.env.APP_KEY ?? process.env.OBSERVE_APP_KEY ?? '',
      appSecret:
        process.env.APP_SECRET ?? process.env.OBSERVE_APP_SECRET ?? '',
    }),
    PrismaModule,
    UsersModule,
    MailModule,
    AuthModule,
    LevelsModule,
    AiModule,
    TasksModule,
    ClassesModule,
    StudentDashboardModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
