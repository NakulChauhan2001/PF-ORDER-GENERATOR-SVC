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
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { SupabaseJwtGuard } from '../../auth/guards/supabase-jwt.guard';
import { OpsKeyGuard } from '../ops/guards/ops-key.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Profile } from '../../auth/auth.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { ApiResponseDto, ApiErrorDto } from '../../common/dto/api-response.dto';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(SupabaseJwtGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new gift order' })
  @ApiResponse({
    status: 201,
    description: 'Order created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: Profile,
  ): Promise<ApiResponseDto<any>> {
    const order = await this.ordersService.createOrder(dto, user);
    return { data: order };
  }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all orders for current user' })
  @ApiResponse({
    status: 200,
    description: 'Orders retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getOrders(@CurrentUser() user: Profile): Promise<ApiResponseDto<any>> {
    const orders = await this.ordersService.getOrders(user);
    return { data: orders };
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden', type: ApiErrorDto })
  @ApiResponse({ status: 404, description: 'Not found', type: ApiErrorDto })
  async getOrderById(
    @Param('id') id: string,
    @CurrentUser() user: Profile,
  ): Promise<ApiResponseDto<any>> {
    const order = await this.ordersService.getOrderById(id, user);
    return { data: order };
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Confirm order and create ops task' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order confirmed successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  async confirmOrder(
    @Param('id') id: string,
    @CurrentUser() user: Profile,
  ): Promise<ApiResponseDto<any>> {
    const order = await this.ordersService.confirmOrder(id, user);
    return { data: order };
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel order (applies cancellation rules)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order cancellation processed',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  async cancelOrder(
    @Param('id') id: string,
    @CurrentUser() user: Profile,
  ): Promise<ApiResponseDto<any>> {
    const order = await this.ordersService.cancelOrder(id, user);
    return { data: order };
  }

  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OpsKeyGuard)
  @ApiOperation({
    summary: 'Update order status (ops-only)',
    description: 'Enforces state machine transitions and computes return eligibility',
  })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order status updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ): Promise<ApiResponseDto<any>> {
    const order = await this.ordersService.updateOrderStatus(id, dto);
    return { data: order };
  }
}

