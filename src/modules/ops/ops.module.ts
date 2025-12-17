import { Module } from '@nestjs/common';
import { OpsController } from './ops.controller';
import { OpsService } from './ops.service';
import { OpsTasksRepository } from './repositories/ops-tasks.repository';
import { MerchantOrdersRepository } from './repositories/merchant-orders.repository';
import { DatabaseModule } from '../../database/database.module';
import { AuditModule } from '../../audit/audit.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [DatabaseModule, AuditModule, ConfigModule],
  controllers: [OpsController],
  providers: [
    OpsService,
    OpsTasksRepository,
    MerchantOrdersRepository,
  ],
  exports: [OpsService, OpsTasksRepository],
})
export class OpsModule {}

