import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { StateMachineService } from './state-machine.service';

describe('StateMachineService', () => {
  let service: StateMachineService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StateMachineService],
    }).compile();

    service = module.get<StateMachineService>(StateMachineService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('registerTransitions', () => {
    it('should register transitions for a state machine', () => {
      service.registerTransitions('test_machine', [
        { from: 'state1', to: 'state2' },
        { from: 'state2', to: 'state3' },
      ]);

      expect(service.canTransition('test_machine', 'state1', 'state2')).toBe(
        true,
      );
      expect(service.canTransition('test_machine', 'state2', 'state3')).toBe(
        true,
      );
      expect(service.canTransition('test_machine', 'state1', 'state3')).toBe(
        false,
      );
    });

    it('should support multiple from states', () => {
      service.registerTransitions('test_machine', [
        { from: ['state1', 'state2'], to: 'state3' },
      ]);

      expect(service.canTransition('test_machine', 'state1', 'state3')).toBe(
        true,
      );
      expect(service.canTransition('test_machine', 'state2', 'state3')).toBe(
        true,
      );
    });
  });

  describe('validateTransition', () => {
    it('should throw BadRequestException for invalid transition', () => {
      service.registerTransitions('test_machine', [
        { from: 'state1', to: 'state2' },
      ]);

      expect(() => {
        service.validateTransition('test_machine', 'state1', 'state3');
      }).toThrow(BadRequestException);
    });

    it('should not throw for valid transition', () => {
      service.registerTransitions('test_machine', [
        { from: 'state1', to: 'state2' },
      ]);

      expect(() => {
        service.validateTransition('test_machine', 'state1', 'state2');
      }).not.toThrow();
    });
  });

  describe('getAllowedNextStates', () => {
    it('should return allowed next states', () => {
      service.registerTransitions('test_machine', [
        { from: 'state1', to: 'state2' },
        { from: 'state1', to: 'state3' },
        { from: 'state2', to: 'state4' },
      ]);

      const allowed = service.getAllowedNextStates('test_machine', 'state1');
      expect(allowed).toContain('state2');
      expect(allowed).toContain('state3');
      expect(allowed).not.toContain('state4');
    });
  });
});

