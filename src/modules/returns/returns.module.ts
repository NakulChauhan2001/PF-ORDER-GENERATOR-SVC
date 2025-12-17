import { Module } from '@nestjs/common';
import { ReturnsController, ReturnsOpsController } from './returns.controller';
import { ReturnsService } from './returns.service';
import { ReturnRequestsRepository } from './repositories/return-requests.repository';
import { DatabaseModule } from '../../database/database.module';
import { OrdersModule } from '../orders/orders.module';
import { StateMachineService } from '../../common/services/state-machine.service';
import { AuditModule } from '../../audit/audit.module';
import { OpsModule } from '../ops/ops.module';

@Module({
  imports: [DatabaseModule, OrdersModule, AuditModule, OpsModule],
  controllers: [ReturnsController, ReturnsOpsController],
  providers: [ReturnsService, ReturnRequestsRepository, StateMachineService],
  exports: [ReturnsService],
})
export class ReturnsModule {}

