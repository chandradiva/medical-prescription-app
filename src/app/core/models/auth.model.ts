/** Standard response wrapper from medical-prescription-api (ApiResponseDto). */
export interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
}

export interface LoginRequest {
  /** Username or email. */
  username: string;
  password: string;
}

export interface Role {
  id: string;
  code: string;
  name: string;
}

export interface UserDetail {
  id: string;
  pharmacyId: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  globalUser: boolean;
  status: string;
  role: Role;
}

export interface TokenResponse {
  tokenType: string;
  accessToken: string;
  /** Seconds. */
  expiresIn: number;
  refreshToken: string;
  /** Seconds. */
  refreshExpiresIn: number;
  user: UserDetail;
}
