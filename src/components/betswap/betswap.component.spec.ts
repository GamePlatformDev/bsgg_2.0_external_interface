import { BetswapComponent } from '@bsgg/components/betswap/betswap.component';
import { MockRabbitMQComponent, RabbitmqComponent } from '@bsgg/components/common/rabbitmq';

const mockRabbitmq = new MockRabbitMQComponent();
const rabbitmq = mockRabbitmq as unknown as RabbitmqComponent;

describe('Betswap', () => {
  describe('init', () => {
    it('should be a constructor', () => {
      // arrange, act
      const component = new BetswapComponent(rabbitmq);
      // assert
      expect(component).toBeDefined();
    });
  });
});
