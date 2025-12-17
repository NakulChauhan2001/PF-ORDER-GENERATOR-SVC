import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PaymentsRepository } from './repositories/payments.repository';
import { GiftOrdersRepository } from '../orders/repositories/gift-orders.repository';
import { AuditService } from '../../audit/audit.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Profile } from '../../auth/auth.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly paymentsRepository: PaymentsRepository,
    private readonly giftOrdersRepository: GiftOrdersRepository,
    private readonly auditService: AuditService,
  ) {}

  async createPayment(dto: CreatePaymentDto, profile: Profile) {
    // Verify order ownership
    const order = await this.giftOrdersRepository.findById(dto.gift_order_id);
    if (!order) {
      throw new NotFoundException(`Order not found: ${dto.gift_order_id}`);
    }
    if (order.profile_id !== profile.id) {
      throw new BadRequestException('Order does not belong to user');
    }

    const payment = await this.paymentsRepository.create({
      gift_order_id: dto.gift_order_id,
      amount_cents: dto.amount_cents,
      currency: dto.currency,
      payment_method: dto.payment_method,
      status: dto.markAsCaptured ? 'captured' : 'pending',
      external_payment_id: dto.external_payment_id || null,
      metadata: dto.metadata || {},
    });

    // If marked as captured, update order status to paid
    if (dto.markAsCaptured) {
      const beforeState = { ...order };
      await this.giftOrdersRepository.update(dto.gift_order_id, {
        status: 'paid',
      });
      const afterState = await this.giftOrdersRepository.findById(
        dto.gift_order_id,
      );

      await this.auditService.logStateChange(
        'gift_order',
        dto.gift_order_id,
        'payment_captured',
        beforeState,
        afterState!,
        'user',
        profile.id,
      );
    }

    await this.auditService.logEvent({
      entityType: 'payment',
      entityId: payment.id,
      eventType: 'payment_created',
      actorType: 'user',
      actorId: profile.id,
      afterState: payment,
    });

    return payment;
  }
}

