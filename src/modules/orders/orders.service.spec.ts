import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { GiftOrdersRepository } from './repositories/gift-orders.repository';
import { AddressesRepository } from './repositories/addresses.repository';
import { ProductSnapshotsRepository } from '../products/repositories/product-snapshots.repository';
import { StateMachineService } from '../../common/services/state-machine.service';
import { AuditService } from '../../audit/audit.service';
import { OpsTasksRepository } from '../ops/repositories/ops-tasks.repository';

describe('OrdersService', () => {
  let service: OrdersService;
  let giftOrdersRepository: jest.Mocked<GiftOrdersRepository>;
  let stateMachineService: jest.Mocked<StateMachineService>;

  const mockProfile = {
    id: 'profile-1',
    supabase_user_id: 'user-1',
    email: 'test@example.com',
  };

  beforeEach(async () => {
    const mockGiftOrdersRepository = {
      findById: jest.fn(),
      findByOrderCode: jest.fn(),
      findByProfileId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      checkOrderCodeExists: jest.fn(),
    };

    const mockAddressesRepository = {
      verifyOwnership: jest.fn(),
    };

    const mockProductSnapshotsRepository = {
      findById: jest.fn(),
    };

    const mockStateMachineService = {
      registerTransitions: jest.fn(),
      validateTransition: jest.fn(),
      canTransition: jest.fn(),
      getAllowedNextStates: jest.fn(),
    };

    const mockAuditService = {
      logEvent: jest.fn(),
      logStateChange: jest.fn(),
    };

    const mockOpsTasksRepository = {
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: GiftOrdersRepository,
          useValue: mockGiftOrdersRepository,
        },
        {
          provide: AddressesRepository,
          useValue: mockAddressesRepository,
        },
        {
          provide: ProductSnapshotsRepository,
          useValue: mockProductSnapshotsRepository,
        },
        {
          provide: StateMachineService,
          useValue: mockStateMachineService,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
        {
          provide: OpsTasksRepository,
          useValue: mockOpsTasksRepository,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    giftOrdersRepository = module.get(GiftOrdersRepository);
    stateMachineService = module.get(StateMachineService);
  });

  describe('cancelOrder', () => {
    it('should cancel immediately for draft status', async () => {
      const order = {
        id: 'order-1',
        profile_id: 'profile-1',
        status: 'draft',
      } as any;

      giftOrdersRepository.findById.mockResolvedValue(order);
      giftOrdersRepository.update.mockResolvedValue({
        ...order,
        status: 'canceled',
      } as any);

      const result = await service.cancelOrder('order-1', mockProfile as any);

      expect(result.status).toBe('canceled');
      expect(stateMachineService.validateTransition).toHaveBeenCalledWith(
        'gift_order',
        'draft',
        'canceled',
      );
    });

    it('should request cancellation for placed status', async () => {
      const order = {
        id: 'order-1',
        profile_id: 'profile-1',
        status: 'placed',
      } as any;

      giftOrdersRepository.findById.mockResolvedValue(order);
      giftOrdersRepository.update.mockResolvedValue({
        ...order,
        status: 'cancel_requested',
      } as any);

      const result = await service.cancelOrder('order-1', mockProfile as any);

      expect(result.status).toBe('cancel_requested');
      expect(stateMachineService.validateTransition).toHaveBeenCalledWith(
        'gift_order',
        'placed',
        'cancel_requested',
      );
    });

    it('should reject cancellation for delivered_to_a status', async () => {
      const order = {
        id: 'order-1',
        profile_id: 'profile-1',
        status: 'delivered_to_a',
      } as any;

      giftOrdersRepository.findById.mockResolvedValue(order);

      await expect(
        service.cancelOrder('order-1', mockProfile as any),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateOrderStatus', () => {
    it('should compute return_eligible_until when status is delivered_to_a', async () => {
      const order = {
        id: 'order-1',
        status: 'shipped_to_a',
        product_snapshot_id: 'snapshot-1',
        delivered_to_a_at: null,
        return_eligible_until: null,
      } as any;

      const productSnapshot = {
        id: 'snapshot-1',
        return_window_days: 7,
      } as any;

      giftOrdersRepository.findById.mockResolvedValue(order);
      const productSnapshotsRepository = {
        findById: jest.fn().mockResolvedValue(productSnapshot),
      };
      (service as any).productSnapshotsRepository = productSnapshotsRepository;

      const deliveredAt = new Date('2025-12-24T10:00:00Z');
      const expectedReturnEligibleUntil = new Date('2025-12-31T10:00:00Z');

      giftOrdersRepository.update.mockResolvedValue({
        ...order,
        status: 'delivered_to_a',
        delivered_to_a_at: deliveredAt.toISOString(),
        return_eligible_until: expectedReturnEligibleUntil.toISOString(),
      } as any);

      const result = await service.updateOrderStatus('order-1', {
        status: 'delivered_to_a',
        delivered_to_a_at: deliveredAt.toISOString(),
      });

      expect(result.return_eligible_until).toBeDefined();
      expect(giftOrdersRepository.update).toHaveBeenCalledWith(
        'order-1',
        expect.objectContaining({
          status: 'delivered_to_a',
          delivered_to_a_at: deliveredAt.toISOString(),
          return_eligible_until: expectedReturnEligibleUntil.toISOString(),
        }),
      );
    });
  });
});

