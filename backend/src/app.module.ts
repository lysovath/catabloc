import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ObserveModule } from './observe.js';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/index.js';
import { UsersModule } from './users/index.js';
import { MailModule } from './mail/index.js';
import { AuthModule } from './auth/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ObserveModule.forRoot({
      serviceId: process.env.SERVICE_ID ?? process.env.OBSERVE_SERVICE_ID ?? 'catabloc-backend',
      appKey: process.env.APP_KEY ?? process.env.OBSERVE_APP_KEY ?? '',
      appSecret: process.env.APP_SECRET ?? process.env.OBSERVE_APP_SECRET ?? '',
    }),
    PrismaModule,
    UsersModule,
    MailModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
