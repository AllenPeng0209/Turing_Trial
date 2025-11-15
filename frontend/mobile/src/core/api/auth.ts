import { httpRequest } from '@core/api/httpClient';
import { GuestLoginRequest, GuestLoginResponse } from '@core/api/types';

export function loginAsGuest(payload: GuestLoginRequest) {
  return httpRequest<GuestLoginResponse>('/v1/auth/guest', {
    method: 'POST',
    body: payload,
  });
}
