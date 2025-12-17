import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { RecipientInvitesRepository } from './repositories/recipient-invites.repository';
import { GiftOrdersRepository } from '../orders/repositories/gift-orders.repository';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../../audit/audit.service';
import { DatabaseService } from '../../database/database.service';
import { CreateRecipientInviteDto } from './dto/create-recipient-invite.dto';
import { Profile } from '../../auth/auth.service';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class RecipientPortalService {
  constructor(
    private readonly recipientInvitesRepository: RecipientInvitesRepository,
    private readonly giftOrdersRepository: GiftOrdersRepository,
    private readonly notificationsService: NotificationsService,
    private readonly auditService: AuditService,
    private readonly databaseService: DatabaseService,
  ) {}

  async createInvite(dto: CreateRecipientInviteDto, profile: Profile) {
    // Verify order ownership
    const order = await this.giftOrdersRepository.findById(dto.gift_order_id);
    if (!order) {
      throw new NotFoundException(`Order not found: ${dto.gift_order_id}`);
    }
    if (order.profile_id !== profile.id) {
      throw new BadRequestException('Order does not belong to user');
    }

    // Generate magic token
    const magicToken = uuidv4();
    const magicTokenHash = await bcrypt.hash(magicToken, 10);

    // Set expiration (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const invite = await this.recipientInvitesRepository.create({
      gift_order_id: dto.gift_order_id,
      recipient_email: dto.recipient_email,
      recipient_name: dto.recipient_name || null,
      magic_token_hash: magicTokenHash,
      expires_at: expiresAt.toISOString(),
    });

    // Update order status to return_portal_ready
    const beforeState = { ...order };
    await this.giftOrdersRepository.update(dto.gift_order_id, {
      status: 'return_portal_ready',
    });
    const afterState = await this.giftOrdersRepository.findById(
      dto.gift_order_id,
    );

    // Log notification (stub)
    await this.notificationsService.logNotification({
      recipient_email: dto.recipient_email,
      notification_type: 'recipient_invite',
      channel: 'email',
      metadata: {
        invite_id: invite.id,
        order_code: order.order_code,
      },
    });

    await this.auditService.logStateChange(
      'gift_order',
      dto.gift_order_id,
      'return_portal_ready',
      beforeState,
      afterState!,
      'user',
      profile.id,
    );

    // Return invite with magic token (only time it's exposed)
    return {
      ...invite,
      magic_token: magicToken, // Only returned on creation
    };
  }

  async authenticateWithMagicToken(magicToken: string): Promise<string> {
    // Hash the provided token and find matching invite
    const invites = await this.recipientInvitesRepository.findByMagicTokenHash(
      magicToken,
    );

    // Since we can't query by hash directly, we need to check all invites
    // For MVP, we'll use a simpler approach: store a lookup table or use a different method
    // For now, let's use a session token approach

    // Find invite by checking hash matches
    // This is inefficient but works for MVP
    const { data: allInvites } = await this.databaseService.client
      .from('recipient_invites')
      .select('*')
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString());

    for (const invite of allInvites || []) {
      const matches = await bcrypt.compare(magicToken, invite.magic_token_hash);
      if (matches) {
        // Mark as used
        await this.recipientInvitesRepository.markAsUsed(invite.id);

        // Return session token (in production, use JWT)
        return `portal_session_${invite.id}`;
      }
    }

    throw new UnauthorizedException('Invalid or expired magic token');
  }

  async getOrderByCode(orderCode: string): Promise<any> {
    const order = await this.giftOrdersRepository.findByOrderCode(orderCode);
    if (!order) {
      throw new NotFoundException(`Order not found: ${orderCode}`);
    }

    // Return limited view (no sensitive data)
    return {
      order_code: order.order_code,
      event_date: order.event_date,
      desired_delivery_start: order.desired_delivery_start,
      desired_delivery_end: order.desired_delivery_end,
      status: order.status,
      return_eligible_until: order.return_eligible_until,
      created_at: order.created_at,
    };
  }
}

