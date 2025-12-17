import { Controller, Post, Body, Param, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { SupabaseJwtGuard } from '../../auth/guards/supabase-jwt.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Profile } from '../../auth/auth.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ApiResponseDto, ApiErrorDto } from '../../common/dto/api-response.dto';

@ApiTags('Payments')
@Controller('orders')
@UseGuards(SupabaseJwtGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post(':id/payments')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create payment record for order',
    description: 'MVP can mark payment as captured immediately',
  })
  @ApiResponse({
    status: 201,
    description: 'Payment created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createPayment(
    @Param('id') orderId: string,
    @Body() dto: Omit<CreatePaymentDto, 'gift_order_id'>,
    @CurrentUser() user: Profile,
  ): Promise<ApiResponseDto<any>> {
    const payment = await this.paymentsService.createPayment(
      { ...dto, gift_order_id: orderId },
      user,
    );
    return { data: payment };
  }
}

