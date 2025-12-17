import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReturnsService } from './returns.service';
import { ReturnRequestsRepository } from './repositories/return-requests.repository';
import { GiftOrdersRepository } from '../orders/repositories/gift-orders.repository';
import { StateMachineService } from '../../common/services/state-machine.service';
import { AuditService } from '../../audit/audit.service';
import { OpsTasksRepository } from '../ops/repositories/ops-tasks.repository';

describe('ReturnsService', () => {
  let service: ReturnsService;
  let returnRequestsRepository: jest.Mocked<ReturnRequestsRepository>;
  let giftOrdersRepository: jest.Mocked<GiftOrdersRepository>;

  beforeEach(async () => {
    const mockReturnRequestsRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByGiftOrderId: jest.fn(),
      update: jest.fn(),
    };

    const mockGiftOrdersRepository = {
      findByOrderCode: jest.fn(),
    };

    const mockStateMachineService = {
      registerTransitions: jest.fn(),
      validateTransition: jest.fn(),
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
        ReturnsService,
        {
          provide: ReturnRequestsRepository,
          useValue: mockReturnRequestsRepository,
        },
        {
          provide: GiftOrdersRepository,
          useValue: mockGiftOrdersRepository,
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

    service = module.get<ReturnsService>(ReturnsService);
    returnRequestsRepository = module.get(ReturnRequestsRepository);
    giftOrdersRepository = module.get(GiftOrdersRepository);
  });

  describe('createReturnRequest', () => {
    it('should reject if return eligibility window has expired', async () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const order = {
        id: 'order-1',
        order_code: 'PG-20251224-ABCD',
        return_eligible_until: pastDate.toISOString(),
      } as any;

      giftOrdersRepository.findByOrderCode.mockResolvedValue(order);

      await expect(
        service.createReturnRequest('PG-20251224-ABCD', {
          choice: 'return',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow return if within eligibility window', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      const order = {
        id: 'order-1',
        order_code: 'PG-20251224-ABCD',
        return_eligible_until: futureDate.toISOString(),
      } as any;

      giftOrdersRepository.findByOrderCode.mockResolvedValue(order);
      returnRequestsRepository.findByGiftOrderId.mockResolvedValue([]);
      returnRequestsRepository.create.mockResolvedValue({
        id: 'return-1',
        gift_order_id: 'order-1',
        status: 'initiated',
        choice: 'return',
      } as any);

      const result = await service.createReturnRequest('PG-20251224-ABCD', {
        choice: 'return',
      });

      expect(result).toBeDefined();
      expect(returnRequestsRepository.create).toHaveBeenCalled();
    });

    it('should allow keep choice even if eligibility expired', async () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const order = {
        id: 'order-1',
        order_code: 'PG-20251224-ABCD',
        return_eligible_until: pastDate.toISOString(),
      } as any;

      giftOrdersRepository.findByOrderCode.mockResolvedValue(order);

      const result = await service.createReturnRequest('PG-20251224-ABCD', {
        choice: 'keep',
      });

      // Type guard: check if result has message property
      if ('message' in result) {
        expect(result.message).toContain('keep');
      } else {
        fail('Expected result to have message property');
      }
      expect(returnRequestsRepository.create).not.toHaveBeenCalled();
    });
  });
});

