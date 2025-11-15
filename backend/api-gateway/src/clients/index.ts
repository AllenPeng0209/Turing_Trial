import { BaseServiceClient } from './baseClient';

export interface GatewayClients {
  user: BaseServiceClient;
  room: BaseServiceClient;
  game: BaseServiceClient;
  chat: BaseServiceClient;
}

export { BaseServiceClient } from './baseClient';
