import { Module } from '@nestjs/common';
import { RecipientInvitesController, RecipientPortalController } from './recipient-portal.controller';
import { RecipientPortalService } from './recipient-portal.service';
import { RecipientInvitesRepository } from './repositories/recipient-invites.repository';
import { DatabaseModule } from '../../database/database.module';
import { OrdersModule } from '../orders/orders.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuditModule } from '../../audit/audit.module';
import { AuthModule } from '../../auth/auth.module';

@Module({
  imports: [
    DatabaseModule,
    OrdersModule,
    NotificationsModule,
    AuditModule,
    AuthModule,
  ],
  controllers: [RecipientInvitesController, RecipientPortalController],
  providers: [RecipientPortalService, RecipientInvitesRepository],
  exports: [RecipientPortalService],
})
export class RecipientPortalModule {}

