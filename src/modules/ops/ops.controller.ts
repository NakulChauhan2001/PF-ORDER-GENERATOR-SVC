import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { OpsService } from './ops.service';
import { OpsKeyGuard } from './guards/ops-key.guard';
import { CreateMerchantOrderDto } from './dto/create-merchant-order.dto';
import { ApiResponseDto, ApiErrorDto } from '../../common/dto/api-response.dto';
import { OpsTaskStatus } from './repositories/ops-tasks.repository';

@ApiTags('Ops')
@Controller('ops')
@UseGuards(OpsKeyGuard)
export class OpsController {
  constructor(private readonly opsService: OpsService) {}

  @Get('tasks')
  @ApiOperation({ summary: 'Get ops tasks (filtered by status)' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['open', 'claimed', 'completed', 'failed'],
    description: 'Filter by task status',
  })
  @ApiResponse({
    status: 200,
    description: 'Tasks retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getTasks(
    @Query('status') status?: OpsTaskStatus,
  ): Promise<ApiResponseDto<any>> {
    const tasks = await this.opsService.getTasks(status);
    return { data: tasks };
  }

  @Post('tasks/:id/claim')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Claim an ops task' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({
    status: 200,
    description: 'Task claimed successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async claimTask(
    @Param('id') id: string,
    @Body() body: { assignedTo: string },
  ): Promise<ApiResponseDto<any>> {
    const task = await this.opsService.claimTask(id, body.assignedTo);
    return { data: task };
  }

  @Post('tasks/:id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete an ops task' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({
    status: 200,
    description: 'Task completed successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async completeTask(
    @Param('id') id: string,
    @Body() body: { assignedTo: string; errorMessage?: string },
  ): Promise<ApiResponseDto<any>> {
    const task = await this.opsService.completeTask(
      id,
      body.assignedTo,
      body.errorMessage,
    );
    return { data: task };
  }

  @Post('merchant-orders')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create merchant order record' })
  @ApiResponse({
    status: 201,
    description: 'Merchant order created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createMerchantOrder(
    @Body() dto: CreateMerchantOrderDto,
  ): Promise<ApiResponseDto<any>> {
    const merchantOrder = await this.opsService.createMerchantOrder(dto);
    return { data: merchantOrder };
  }
}

