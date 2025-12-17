import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { ReturnsService } from './returns.service';
import { OpsKeyGuard } from '../ops/guards/ops-key.guard';
import { CreateReturnRequestDto } from './dto/create-return-request.dto';
import { UpdateReturnStatusDto } from './dto/update-return-status.dto';
import { ApiResponseDto, ApiErrorDto } from '../../common/dto/api-response.dto';

@ApiTags('Returns')
@Controller('portal/orders/:orderCode/returns')
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create return request',
    description: 'Checks return eligibility before creating request',
  })
  @ApiParam({ name: 'orderCode', description: 'Order code' })
  @ApiResponse({
    status: 201,
    description: 'Return request created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  async createReturnRequest(
    @Param('orderCode') orderCode: string,
    @Body() dto: CreateReturnRequestDto,
  ): Promise<ApiResponseDto<any>> {
    const result = await this.returnsService.createReturnRequest(
      orderCode,
      dto,
    );
    return { data: result };
  }
}

@ApiTags('Returns')
@Controller('returns')
@UseGuards(OpsKeyGuard)
export class ReturnsOpsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get return request by ID' })
  @ApiParam({ name: 'id', description: 'Return request ID' })
  @ApiResponse({
    status: 200,
    description: 'Return request retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Not found', type: ApiErrorDto })
  async getReturnRequest(
    @Param('id') id: string,
  ): Promise<ApiResponseDto<any>> {
    const returnRequest = await this.returnsService.getReturnRequestById(id);
    return { data: returnRequest };
  }

  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update return request status (ops-only)',
    description: 'Enforces state machine transitions',
  })
  @ApiParam({ name: 'id', description: 'Return request ID' })
  @ApiResponse({
    status: 200,
    description: 'Return status updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateReturnStatusDto,
  ): Promise<ApiResponseDto<any>> {
    const returnRequest = await this.returnsService.updateReturnStatus(
      id,
      dto,
    );
    return { data: returnRequest };
  }
}

