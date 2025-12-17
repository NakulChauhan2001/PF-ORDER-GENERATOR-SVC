import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { GiftOrdersRepository } from './repositories/gift-orders.repository';
import { AddressesRepository } from './repositories/addresses.repository';
import { DatabaseModule } from '../../database/database.module';
import { ProductsModule } from '../products/products.module';
import { StateMachineService } from '../../common/services/state-machine.service';
import { AuditModule } from '../../audit/audit.module';
import { OpsModule } from '../ops/ops.module';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [DatabaseModule, ProductsModule, AuditModule, OpsModule, AuthModule],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    GiftOrdersRepository,
    AddressesRepository,
    StateMachineService,
  ],
  exports: [OrdersService, GiftOrdersRepository],
})
export class OrdersModule {}

