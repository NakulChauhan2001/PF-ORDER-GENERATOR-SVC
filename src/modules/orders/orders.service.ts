import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { GiftOrdersRepository, GiftOrderStatus } from './repositories/gift-orders.repository';
import { AddressesRepository } from './repositories/addresses.repository';
import { ProductSnapshotsRepository } from '../products/repositories/product-snapshots.repository';
import { StateMachineService } from '../../common/services/state-machine.service';
import { AuditService } from '../../audit/audit.service';
import { OpsTasksRepository } from '../ops/repositories/ops-tasks.repository';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { Profile } from '../../auth/auth.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class OrdersService {
  constructor(
    private readonly giftOrdersRepository: GiftOrdersRepository,
    private readonly addressesRepository: AddressesRepository,
    private readonly productSnapshotsRepository: ProductSnapshotsRepository,
    private readonly stateMachineService: StateMachineService,
    private readonly auditService: AuditService,
    private readonly opsTasksRepository: OpsTasksRepository,
  ) {
    this.initializeStateMachine();
  }

  private initializeStateMachine() {
    // Register gift order status transitions
    this.stateMachineService.registerTransitions('gift_order', [
      { from: 'draft', to: 'quoted' },
      { from: 'quoted', to: 'payment_pending' },
      { from: 'payment_pending', to: 'paid' },
      { from: 'paid', to: 'queued_for_ops' },
      { from: 'queued_for_ops', to: 'placed' },
      { from: 'placed', to: 'shipped_to_a' },
      { from: 'shipped_to_a', to: 'delivered_to_a' },
      { from: 'delivered_to_a', to: 'return_portal_ready' },
      { from: 'return_portal_ready', to: 'closed' },
      // Cancellation transitions
      {
        from: ['draft', 'quoted', 'payment_pending', 'paid', 'queued_for_ops'],
        to: 'canceled',
      },
      { from: ['placed', 'shipped_to_a'], to: 'cancel_requested' },
      { from: 'cancel_requested', to: 'canceled' },
      { from: 'cancel_requested', to: 'placed' },
      { from: 'cancel_requested', to: 'shipped_to_a' },
    ]);
  }

  generateOrderCode(): string {
    // Generate human-friendly order code: PG-YYYYMMDD-XXXX
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `PG-${dateStr}-${random}`;
  }

  async generateUniqueOrderCode(): Promise<string> {
    let orderCode = this.generateOrderCode();
    let attempts = 0;
    const maxAttempts = 10;

    while (
      (await this.giftOrdersRepository.checkOrderCodeExists(orderCode)) &&
      attempts < maxAttempts
    ) {
      orderCode = this.generateOrderCode();
      attempts++;
    }

    if (attempts >= maxAttempts) {
      throw new Error('Failed to generate unique order code');
    }

    return orderCode;
  }

  async createOrder(dto: CreateOrderDto, profile: Profile) {
    // Verify address ownership
    await this.addressesRepository.verifyOwnership(
      dto.shipping_address_id,
      profile.id,
    );

    // Verify product snapshot exists
    const productSnapshot =
      await this.productSnapshotsRepository.findById(dto.product_snapshot_id);
    if (!productSnapshot) {
      throw new NotFoundException(
        `Product snapshot not found: ${dto.product_snapshot_id}`,
      );
    }

    const orderCode = await this.generateUniqueOrderCode();

    const order = await this.giftOrdersRepository.create({
      order_code: orderCode,
      profile_id: profile.id,
      product_snapshot_id: dto.product_snapshot_id,
      shipping_address_id: dto.shipping_address_id,
      event_date: dto.event_date,
      desired_delivery_start: dto.desired_delivery_start,
      desired_delivery_end: dto.desired_delivery_end,
      status: 'draft',
      quote_amount_cents: productSnapshot.price_cents,
      metadata: {},
    });

    await this.auditService.logEvent({
      entityType: 'gift_order',
      entityId: order.id,
      eventType: 'order_created',
      actorType: 'user',
      actorId: profile.id,
      afterState: order,
      metadata: { order_code: orderCode },
    });

    return order;
  }

  async getOrders(profile: Profile) {
    return this.giftOrdersRepository.findByProfileId(profile.id);
  }

  async getOrderById(id: string, profile: Profile) {
    const order = await this.giftOrdersRepository.findById(id);
    if (!order) {
      throw new NotFoundException(`Order not found: ${id}`);
    }
    if (order.profile_id !== profile.id) {
      throw new ForbiddenException('Order does not belong to user');
    }
    return order;
  }

  async getOrderByCode(orderCode: string) {
    const order = await this.giftOrdersRepository.findByOrderCode(orderCode);
    if (!order) {
      throw new NotFoundException(`Order not found: ${orderCode}`);
    }
    return order;
  }

  async confirmOrder(id: string, profile: Profile) {
    const order = await this.getOrderById(id, profile);

    if (order.status !== 'paid') {
      throw new BadRequestException(
        `Order must be in 'paid' status to confirm. Current status: ${order.status}`,
      );
    }

    const beforeState = { ...order };

    // Update status to queued_for_ops
    this.stateMachineService.validateTransition(
      'gift_order',
      order.status,
      'queued_for_ops',
    );

    const updatedOrder = await this.giftOrdersRepository.update(id, {
      status: 'queued_for_ops',
    });

    // Create ops task
    await this.opsTasksRepository.create({
      task_type: 'place_order',
      gift_order_id: id,
      status: 'open',
      priority: 5,
      metadata: {},
    });

    await this.auditService.logStateChange(
      'gift_order',
      id,
      'order_confirmed',
      beforeState,
      updatedOrder,
      'user',
      profile.id,
    );

    return updatedOrder;
  }

  async cancelOrder(id: string, profile: Profile) {
    const order = await this.getOrderById(id, profile);

    const beforeState = { ...order };

    // Apply cancellation rules
    if (
      ['draft', 'quoted', 'payment_pending', 'paid', 'queued_for_ops'].includes(
        order.status,
      )
    ) {
      // Immediate cancellation
      this.stateMachineService.validateTransition(
        'gift_order',
        order.status,
        'canceled',
      );

      const updatedOrder = await this.giftOrdersRepository.update(id, {
        status: 'canceled',
      });

      await this.auditService.logStateChange(
        'gift_order',
        id,
        'order_canceled',
        beforeState,
        updatedOrder,
        'user',
        profile.id,
        { cancellation_type: 'immediate' },
      );

      return updatedOrder;
    } else if (['placed', 'shipped_to_a'].includes(order.status)) {
      // Request cancellation (ops required)
      this.stateMachineService.validateTransition(
        'gift_order',
        order.status,
        'cancel_requested',
      );

      const updatedOrder = await this.giftOrdersRepository.update(id, {
        status: 'cancel_requested',
      });

      // Create ops task
      await this.opsTasksRepository.create({
        task_type: 'cancel_order',
        gift_order_id: id,
        status: 'open',
        priority: 7,
        metadata: {},
      });

      await this.auditService.logStateChange(
        'gift_order',
        id,
        'cancel_requested',
        beforeState,
        updatedOrder,
        'user',
        profile.id,
        { cancellation_type: 'ops_required' },
      );

      return updatedOrder;
    } else if (order.status === 'delivered_to_a') {
      throw new BadRequestException(
        'Cannot cancel order that has been delivered. Use return flow instead.',
      );
    } else {
      throw new BadRequestException(
        `Cannot cancel order in status: ${order.status}`,
      );
    }
  }

  async updateOrderStatus(
    id: string,
    dto: UpdateOrderStatusDto,
    actorId?: string,
  ) {
    const order = await this.giftOrdersRepository.findById(id);
    if (!order) {
      throw new NotFoundException(`Order not found: ${id}`);
    }

    const beforeState = { ...order };
    const updates: Partial<typeof order> = {
      status: dto.status,
    };

    // Validate transition
    this.stateMachineService.validateTransition(
      'gift_order',
      order.status,
      dto.status,
    );

    // If status is delivered_to_a, compute return_eligible_until
    if (dto.status === 'delivered_to_a' && !order.delivered_to_a_at) {
      const productSnapshot =
        await this.productSnapshotsRepository.findById(
          order.product_snapshot_id,
        );
      if (!productSnapshot) {
        throw new NotFoundException('Product snapshot not found');
      }

      const deliveredAt = dto.delivered_to_a_at
        ? new Date(dto.delivered_to_a_at)
        : new Date();

      const returnEligibleUntil = new Date(deliveredAt);
      returnEligibleUntil.setDate(
        returnEligibleUntil.getDate() + productSnapshot.return_window_days,
      );

      updates.delivered_to_a_at = deliveredAt.toISOString();
      updates.return_eligible_until = returnEligibleUntil.toISOString();
    }

    const updatedOrder = await this.giftOrdersRepository.update(id, updates);

    await this.auditService.logStateChange(
      'gift_order',
      id,
      'status_updated',
      beforeState,
      updatedOrder,
      'ops',
      actorId,
      {
        status_change: {
          from: beforeState.status,
          to: dto.status,
        },
        ...(updates.return_eligible_until && {
          return_eligible_until_computed: updates.return_eligible_until,
        }),
      },
    );

    return updatedOrder;
  }
}

