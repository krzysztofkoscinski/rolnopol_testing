import { BaseApiClient } from '../base-api-client';
import { acknowledgementSchema } from '../schemas/common.schema';
import { profileResponseSchema, sessionResponseSchema } from '../schemas/user.schema';

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  displayedName?: string;
}

export class AuthClient extends BaseApiClient {
  register(registration: Registration) {
    return this.send('POST', 'register', sessionResponseSchema, registration);
  }

  login(credentials: Credentials) {
    return this.send('POST', 'login', sessionResponseSchema, credentials);
  }

  logout() {
    return this.send('POST', 'logout', acknowledgementSchema);
  }

  getProfile() {
    return this.send('GET', 'users/profile', profileResponseSchema);
  }
}
