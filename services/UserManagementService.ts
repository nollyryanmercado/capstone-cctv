/**
 * UserManagementService
 *
 * Handles user management operations (list, delete).
 */

import axios, { AxiosInstance } from 'axios';

export interface User {
  name: string;
  safe_name: string;
  registered_at: string;
  has_photo: boolean;
}

export interface UsersResponse {
  users: User[];
}

export class UserManagementService {
  private readonly axiosInstance: AxiosInstance;
  private authToken: string;

  constructor(apiEndpoint: string, authToken: string) {
    if (!apiEndpoint.startsWith('https://') && !apiEndpoint.startsWith('http://')) {
      throw new Error('Invalid API endpoint');
    }

    this.authToken = authToken;
    this.axiosInstance = axios.create({
      baseURL: apiEndpoint,
      timeout: 10000,
    });
  }

  /**
   * Get list of all registered users
   */
  public async listUsers(): Promise<User[]> {
    try {
      const response = await this.axiosInstance.get<UsersResponse>(
        '/api/v1/users',
        {
          headers: {
            Authorization: `Bearer ${this.authToken}`,
          },
        }
      );

      return response.data.users;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('[UserManagementService] Failed to list users:', error.message);
      } else {
        console.error('[UserManagementService] Unexpected error:', error);
      }
      return [];
    }
  }

  /**
   * Delete a user by safe_name
   */
  public async deleteUser(safeName: string): Promise<boolean> {
    try {
      await this.axiosInstance.delete(
        `/api/v1/users/${safeName}`,
        {
          headers: {
            Authorization: `Bearer ${this.authToken}`,
          },
        }
      );

      console.log('[UserManagementService] User deleted:', safeName);
      return true;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('[UserManagementService] Failed to delete user:', error.message);
      } else {
        console.error('[UserManagementService] Unexpected error:', error);
      }
      return false;
    }
  }

  /**
   * Get photo URL for a user
   */
  public getPhotoUrl(safeName: string): string {
    return `${this.axiosInstance.defaults.baseURL}/api/v1/users/${safeName}/photo`;
  }

  public setAuthToken(token: string): void {
    this.authToken = token;
  }
}
