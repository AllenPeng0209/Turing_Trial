import type { UserProfile } from '@turing_trial/common';
import { JwtService } from '@turing_trial/common';
import type { UserRepository } from '../repositories/userRepository';

export interface GuestLoginInput {
  deviceId: string;
  platform: UserProfile['platform'];
  nickname?: string;
  avatarUrl?: string | null;
}

export interface GuestLoginResult {
  user: UserProfile;
  accessToken: string;
  expiresIn: number;
}

export class AuthService {
  constructor(private readonly repository: UserRepository, private readonly jwt: JwtService) { }

  private buildDefaultNickname(deviceId: string) {
    const suffix = deviceId.slice(-4);
    return `梦境访客${suffix}`;
  }

  async guestLogin(input: GuestLoginInput): Promise<GuestLoginResult> {
    const nickname = input.nickname?.trim() || this.buildDefaultNickname(input.deviceId);
    const user = await this.repository.saveGuest({
      nickname,
      avatarUrl: input.avatarUrl,
      deviceId: input.deviceId,
      platform: input.platform,
    });

    const expiresInSeconds = 60 * 60 * 2;
    const accessToken = this.jwt.sign({ userId: user.id, nickname: user.nickname }, { expiresIn: expiresInSeconds });

    return {
      user,
      accessToken,
      expiresIn: expiresInSeconds,
    };
  }
}
