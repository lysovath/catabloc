import { ApiProperty } from '@nestjs/swagger';
import { ClassSummaryDto } from '../../classes/dto/index.js';
import { UpcomingTaskDto } from '../../tasks/dto/index.js';

export { ClassSummaryDto } from '../../classes/dto/index.js';
export { UpcomingTaskDto } from '../../tasks/dto/index.js';

export class StudentDashboardResponseDto {
  @ApiProperty({ type: [ClassSummaryDto], description: 'List of classes the student is enrolled in with completion metrics' })
  enrolledClasses!: ClassSummaryDto[];

  @ApiProperty({ type: [UpcomingTaskDto], description: 'Upcoming incomplete tasks with future deadlines' })
  upcomingTasks!: UpcomingTaskDto[];
}
