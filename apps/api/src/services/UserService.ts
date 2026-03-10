import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { User } from '@society-app/shared';
import { UserRepository } from '../repositories/UserRepository';
import { errors } from '../utils/errors';
import { parsePagination, buildPaginationMeta } from '../utils/pagination';
import type { PaginatedResult } from '@society-app/shared';

export class UserService {
  private repo: UserRepository;

  constructor(db: IDbAdapter) {
    this.repo = new UserRepository(db);
  }

  async list(params: { page?: number; limit?: number; search?: string; isActive?: boolean }): Promise<PaginatedResult<User>> {
    const { page, limit, offset } = parsePagination(params);
    const { users, total } = await this.repo.list({ page, limit, offset, search: params.search, isActive: params.isActive });
    return { data: users, pagination: buildPaginationMeta(total, page, limit) };
  }

  async getById(id: string): Promise<User> {
    const user = await this.repo.findById(id);
    if (!user) throw errors.notFound('User', id);
    return user;
  }

  async update(id: string, data: Partial<Pick<User, 'name' | 'isActive'>>): Promise<User> {
    const updated = await this.repo.update(id, data);
    if (!updated) throw errors.notFound('User', id);
    return updated;
  }

  async deactivate(id: string): Promise<void> {
    const user = await this.repo.findById(id);
    if (!user) throw errors.notFound('User', id);
    if (user.isAppAdmin) throw errors.forbidden('Cannot deactivate an App Administrator');
    await this.repo.update(id, { isActive: false });
  }
}
