import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { RecipientPortalService } from './recipient-portal.service';
import { SupabaseJwtGuard } from '../../auth/guards/supabase-jwt.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Profile } from '../../auth/auth.service';
import { CreateRecipientInviteDto } from './dto/create-recipient-invite.dto';
import { PortalAuthDto } from './dto/portal-auth.dto';
import { ApiResponseDto, ApiErrorDto } from '../../common/dto/api-response.dto';

@ApiTags('Recipient Portal')
@Controller('recipient-invites')
export class RecipientInvitesController {
  constructor(private readonly recipientPortalService: RecipientPortalService) {}

  @Post()
  @UseGuards(SupabaseJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create recipient invite and set order to return_portal_ready',
  })
  @ApiResponse({
    status: 201,
    description: 'Invite created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createInvite(
    @Body() dto: CreateRecipientInviteDto,
    @CurrentUser() user: Profile,
  ): Promise<ApiResponseDto<any>> {
    const invite = await this.recipientPortalService.createInvite(dto, user);
    return { data: invite };
  }
}

@ApiTags('Recipient Portal')
@Controller('portal')
export class RecipientPortalController {
  constructor(private readonly recipientPortalService: RecipientPortalService) {}

  @Post('auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Authenticate with magic token',
    description: 'Returns a session token for portal access',
  })
  @ApiResponse({
    status: 200,
    description: 'Authentication successful',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized', type: ApiErrorDto })
  async authenticate(
    @Body() dto: PortalAuthDto,
  ): Promise<ApiResponseDto<{ session_token: string }>> {
    const sessionToken =
      await this.recipientPortalService.authenticateWithMagicToken(
        dto.magic_token,
      );
    return { data: { session_token: sessionToken } };
  }

  @Get('orders/:orderCode')
  @ApiOperation({
    summary: 'Get limited order view by order code',
    description: 'Returns order information without sensitive data',
  })
  @ApiParam({ name: 'orderCode', description: 'Order code' })
  @ApiResponse({
    status: 200,
    description: 'Order retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Not found', type: ApiErrorDto })
  async getOrderByCode(
    @Param('orderCode') orderCode: string,
  ): Promise<ApiResponseDto<any>> {
    const order = await this.recipientPortalService.getOrderByCode(orderCode);
    return { data: order };
  }
}

