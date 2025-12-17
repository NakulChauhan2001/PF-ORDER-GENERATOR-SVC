import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { OpsTasksRepository, OpsTaskStatus } from './repositories/ops-tasks.repository';
import { MerchantOrdersRepository } from './repositories/merchant-orders.repository';
import { AuditService } from '../../audit/audit.service';
import { CreateMerchantOrderDto } from './dto/create-merchant-order.dto';

@Injectable()
export class OpsService {
  constructor(
    private readonly opsTasksRepository: OpsTasksRepository,
    private readonly merchantOrdersRepository: MerchantOrdersRepository,
    private readonly auditService: AuditService,
  ) {}

  async getTasks(status?: OpsTaskStatus) {
    if (status) {
      return this.opsTasksRepository.findByStatus(status);
    }
    return this.opsTasksRepository.findByStatus('open');
  }

  async claimTask(id: string, assignedTo: string) {
    const task = await this.opsTasksRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Ops task not found: ${id}`);
    }

    if (task.status !== 'open') {
      throw new BadRequestException(
        `Task is not open. Current status: ${task.status}`,
      );
    }

    const beforeState = { ...task };

    const updatedTask = await this.opsTasksRepository.update(id, {
      status: 'claimed',
      assigned_to: assignedTo,
      claimed_at: new Date().toISOString(),
    });

    await this.auditService.logStateChange(
      'ops_task',
      id,
      'task_claimed',
      beforeState,
      updatedTask,
      'ops',
      assignedTo,
    );

    return updatedTask;
  }

  async completeTask(id: string, assignedTo: string, errorMessage?: string) {
    const task = await this.opsTasksRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Ops task not found: ${id}`);
    }

    if (task.status !== 'claimed') {
      throw new BadRequestException(
        `Task must be claimed to complete. Current status: ${task.status}`,
      );
    }

    const beforeState = { ...task };

    const updatedTask = await this.opsTasksRepository.update(id, {
      status: errorMessage ? 'failed' : 'completed',
      error_message: errorMessage || null,
      completed_at: new Date().toISOString(),
    });

    await this.auditService.logStateChange(
      'ops_task',
      id,
      'task_completed',
      beforeState,
      updatedTask,
      'ops',
      assignedTo,
    );

    return updatedTask;
  }

  async createMerchantOrder(dto: CreateMerchantOrderDto) {
    const merchantOrder = await this.merchantOrdersRepository.create({
      gift_order_id: dto.giftOrderId,
      merchant_order_id: dto.merchantOrderId,
      tracking_id: dto.trackingId || null,
      tracking_url: dto.trackingUrl || null,
      metadata: {},
    });

    await this.auditService.logEvent({
      entityType: 'merchant_order',
      entityId: merchantOrder.id,
      eventType: 'merchant_order_created',
      actorType: 'ops',
      afterState: merchantOrder,
      metadata: {
        gift_order_id: dto.giftOrderId,
        merchant_order_id: dto.merchantOrderId,
      },
    });

    return merchantOrder;
  }
}

