import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ReturnRequestsRepository, ReturnRequestStatus } from './repositories/return-requests.repository';
import { GiftOrdersRepository } from '../orders/repositories/gift-orders.repository';
import { StateMachineService } from '../../common/services/state-machine.service';
import { AuditService } from '../../audit/audit.service';
import { OpsTasksRepository } from '../ops/repositories/ops-tasks.repository';
import { CreateReturnRequestDto } from './dto/create-return-request.dto';
import { UpdateReturnStatusDto } from './dto/update-return-status.dto';

@Injectable()
export class ReturnsService {
  constructor(
    private readonly returnRequestsRepository: ReturnRequestsRepository,
    private readonly giftOrdersRepository: GiftOrdersRepository,
    private readonly stateMachineService: StateMachineService,
    private readonly auditService: AuditService,
    private readonly opsTasksRepository: OpsTasksRepository,
  ) {
    this.initializeStateMachine();
  }

  private initializeStateMachine() {
    // Register return request status transitions
    this.stateMachineService.registerTransitions('return_request', [
      { from: 'initiated', to: 'pickup_scheduled' },
      { from: 'pickup_scheduled', to: 'picked_up' },
      { from: 'picked_up', to: 'refunded_to_pg' },
      { from: 'refunded_to_pg', to: 'payout_sent' },
      { from: 'refunded_to_pg', to: 'replacement_ordered' },
      { from: 'payout_sent', to: 'completed' },
      { from: 'replacement_ordered', to: 'completed' },
      { from: 'initiated', to: 'rejected' },
    ]);
  }

  async createReturnRequest(
    orderCode: string,
    dto: CreateReturnRequestDto,
  ) {
    const order = await this.giftOrdersRepository.findByOrderCode(orderCode);
    if (!order) {
      throw new NotFoundException(`Order not found: ${orderCode}`);
    }

    // Check return eligibility
    if (!order.return_eligible_until) {
      throw new BadRequestException(
        'Order is not eligible for returns (not yet delivered)',
      );
    }

    const now = new Date();
    const returnEligibleUntil = new Date(order.return_eligible_until);

    if (now > returnEligibleUntil) {
      throw new BadRequestException(
        'Return eligibility window has expired. Only "keep" choice is allowed.',
      );
    }

    if (dto.choice === 'keep') {
      // Just return success, no return request created
      return { message: 'Choice recorded: keep' };
    }

    // Check if return request already exists
    const existingReturns =
      await this.returnRequestsRepository.findByGiftOrderId(order.id);
    if (existingReturns.length > 0) {
      throw new BadRequestException('Return request already exists for this order');
    }

    const returnRequest = await this.returnRequestsRepository.create({
      gift_order_id: order.id,
      status: 'initiated',
      reason: dto.reason || null,
      choice: dto.choice,
      metadata: {},
    });

    // Create ops task for pickup scheduling
    await this.opsTasksRepository.create({
      task_type: 'schedule_pickup',
      gift_order_id: order.id,
      return_request_id: returnRequest.id,
      status: 'open',
      priority: 5,
      metadata: {},
    });

    await this.auditService.logEvent({
      entityType: 'return_request',
      entityId: returnRequest.id,
      eventType: 'return_request_created',
      actorType: 'user',
      afterState: returnRequest,
      metadata: {
        order_code: orderCode,
        choice: dto.choice,
      },
    });

    return returnRequest;
  }

  async getReturnRequestById(id: string) {
    const returnRequest = await this.returnRequestsRepository.findById(id);
    if (!returnRequest) {
      throw new NotFoundException(`Return request not found: ${id}`);
    }
    return returnRequest;
  }

  async updateReturnStatus(
    id: string,
    dto: UpdateReturnStatusDto,
    actorId?: string,
  ) {
    const returnRequest = await this.returnRequestsRepository.findById(id);
    if (!returnRequest) {
      throw new NotFoundException(`Return request not found: ${id}`);
    }

    const beforeState = { ...returnRequest };

    // Validate transition
    this.stateMachineService.validateTransition(
      'return_request',
      returnRequest.status,
      dto.status,
    );

    const updatedReturn = await this.returnRequestsRepository.update(id, {
      status: dto.status,
    });

    await this.auditService.logStateChange(
      'return_request',
      id,
      'status_updated',
      beforeState,
      updatedReturn,
      'ops',
      actorId,
      {
        status_change: {
          from: beforeState.status,
          to: dto.status,
        },
      },
    );

    return updatedReturn;
  }
}

