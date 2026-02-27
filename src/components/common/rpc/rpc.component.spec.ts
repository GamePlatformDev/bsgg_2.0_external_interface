import {
  MockRabbitMQComponent,
  RabbitmqComponent,
  RpcError,
} from '@bsgg/components/common/rabbitmq';
import { EXTERNAL_REQUEST } from '@bsgg/constants/rabbitMq';
import { Logger } from '@bsgg/lib/logger';

import { RpcComponent } from './rpc.component';
import { RpcCommand } from './rpc.types';

jest.mock('../../../lib/logger');

const mockRabbitMQ = new MockRabbitMQComponent();

const deps: [RabbitmqComponent] = [mockRabbitMQ as unknown as RabbitmqComponent];

const defaultPayload = {
  cmd: RpcCommand.GetCasinoGames,
  data: { mock: true },
};

describe('Rpc Component', () => {
  let component: RpcComponent;
  beforeEach(() => {
    jest.clearAllMocks();
    component = new RpcComponent(...deps);
  });

  describe('init', () => {
    it('should be a constructor', () => {
      expect(component).toBeDefined();
    });
    it('should create logger instance', () => {
      expect(Logger).toHaveBeenCalledOnce();
      expect(Logger).toHaveBeenCalledWith('RPC');
    });
  });

  describe('init', () => {
    it('should setup request queue', async () => {
      await component.init();
      expect(mockRabbitMQ.setup).toHaveBeenNthCalledWith(1, EXTERNAL_REQUEST);
    });

    it('should consume request queue', async () => {
      await component.init();
      expect(mockRabbitMQ.consume).toHaveBeenNthCalledWith(
        1,
        EXTERNAL_REQUEST,
        expect.any(Function),
      );
    });
  });

  describe('register handler', () => {
    it('should register handler', async () => {
      // arrange
      await component.init();
      const handler = jest.fn();
      // act
      component.registerHandler(RpcCommand.GetCasinoGames, handler);
      const payload = { cmd: RpcCommand.GetCasinoGames, data: { test: '123' } };
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, payload, 'mock-queue');
      // assert
      expect(handler).toHaveBeenCalledOnce();
      expect(handler).toHaveBeenCalledWith({ test: '123' });
    });

    it('should not register handler twice', async () => {
      // arrange
      await component.init();
      const handler = jest.fn();
      const handler2 = jest.fn();
      // act
      component.registerHandler(RpcCommand.GetCasinoGames, handler);
      component.registerHandler(RpcCommand.GetCasinoGames, handler2);
      const payload = { ...defaultPayload, cmd: RpcCommand.GetCasinoGames };
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, payload, 'mock-queue');
      // assert
      expect(handler).toHaveBeenCalledOnce();
      expect(handler2).not.toHaveBeenCalled();
    });
  });

  describe('handle messages', () => {
    it('should return error if command is not supported', async () => {
      // arrange
      await component.init();
      // act
      const payload = { ...defaultPayload, id: '123', cmd: 'UnknownCommand' };
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, payload, 'mock-queue');
      // assert
      const [, , response] = mockRabbitMQ.publish.mock.calls[0];
      expect(response).toEqual({
        id: '123',
        cmd: 'UnknownCommand',
        data: { error: 'Unknown command UnknownCommand', details: null },
      });
    });

    it('should return error if handler was not registered', async () => {
      // arrange
      await component.init();
      // act
      const payload = { ...defaultPayload, id: '123', cmd: RpcCommand.GetCasinoGames };
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, payload, 'mock-queue');
      // assert
      const [, , response] = mockRabbitMQ.publish.mock.calls[0];
      expect(response).toEqual({
        id: '123',
        cmd: RpcCommand.GetCasinoGames,
        data: { error: 'Handler for command GetCasinoGames was not registered', details: null },
      });
    });

    it('should call handler', async () => {
      // arrange
      await component.init();
      const handler = jest.fn();
      component.registerHandler(RpcCommand.GetCasinoGames, handler);
      // act
      const payload = {
        ...defaultPayload,
        cmd: RpcCommand.GetCasinoGames,
        data: { mock: true },
      };
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, payload, 'mock-queue');
      // assert
      expect(handler).toHaveBeenCalledOnce();
      expect(handler).toHaveBeenCalledWith({ mock: true });
    });

    it('should ignore messages without reply to', async () => {
      // arrange
      await component.init();
      const handler = jest.fn();
      component.registerHandler(RpcCommand.GetCasinoGames, handler);
      // act
      const payload = { ...defaultPayload, cmd: RpcCommand.GetCasinoGames };
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, payload, null);
      // assert
      expect(handler).not.toHaveBeenCalled();
    });

    it('should send result to replyTo', async () => {
      // arrange
      await component.init();
      const handler = jest.fn().mockResolvedValue({ handled: true });
      component.registerHandler(RpcCommand.GetCasinoGames, handler);
      // act
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, defaultPayload, 'response-queue');
      // assert
      expect(mockRabbitMQ.publish).toHaveBeenCalledOnce();
      expect(mockRabbitMQ.publish).toHaveBeenCalledWith('', 'response-queue', {
        ...defaultPayload,
        data: { handled: true },
      });
    });

    it('should handle handler exceptions', async () => {
      // arrange
      await component.init();
      const handler = jest
        .fn()
        .mockRejectedValue(
          new RpcError('mock-error', { code: 1, description: 'desc', message: 'message' }),
        );
      component.registerHandler(RpcCommand.GetCasinoGames, handler);
      // act
      await mockRabbitMQ.mockReceive(EXTERNAL_REQUEST.queue, defaultPayload, 'response-queue');
      // assert
      expect(mockRabbitMQ.publish).toHaveBeenCalledOnce();
      expect(mockRabbitMQ.publish).toHaveBeenCalledWith('', 'response-queue', {
        ...defaultPayload,
        data: {
          error: 'mock-error',
          details: { code: 1, description: 'desc', message: 'message' },
        },
      });
    });
  });
});
