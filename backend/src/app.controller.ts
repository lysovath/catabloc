import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('System')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'Root service health check',
    description: 'Returns a simple greeting indicating the service is running.',
  })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy.',
    type: String,
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
