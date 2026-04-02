import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  Inject,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';
import Redis from 'ioredis';

import { User } from '../../entities/user.entity';
import { REDIS_CLIENT } from '../../common/redis/redis.module';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import {
  RegisterDto,
  LoginDto,
  UpdateProfileDto,
  ChangePasswordDto,
} from './auth.dto';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @Inject(REDIS_CLIENT)
    private readonly redis: Redis,
  ) {}

  // ── Register ────────────────────────────────────────────────────────────
  async register(dto: RegisterDto) {
    const exists = await this.userRepo.findOne({
      where: { email: dto.email },
    });
    if (exists) throw new ConflictException('Email already registered');

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    const hashed = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      fullName: dto.fullName,
      email: dto.email,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      password: hashed,
      phoneNumber: dto.phoneNumber,
    });
    await this.userRepo.save(user);

    const tokens = await this._issueTokens(user);
    return { user: this._sanitize(user), ...tokens };
  }

  // ── Login ────────────────────────────────────────────────────────────────
  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email },
      select: [
        'id',
        'email',
        'fullName',
        'password',
        'role',
        'isActive',
        'phoneNumber',
        'profilePicture',
        'createdAt',
        'updatedAt',
      ],
    });

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    const tokens = await this._issueTokens(user);
    return { user: this._sanitize(user), ...tokens };
  }

  // ── Refresh ──────────────────────────────────────────────────────────────
  async refresh(refreshToken: string) {
    // Find which userId owns this refresh token
    // Key pattern: refresh:<userId>:<tokenId>
    const keys = await this.redis.keys(`refresh:*`);
    let userId: string | null = null;

    for (const key of keys) {
      const stored = await this.redis.get(key);
      if (stored === refreshToken) {
        userId = key.split(':')[1];
        await this.redis.del(key); // rotate — old token invalid
        break;
      }
    }

    if (!userId) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.userRepo.findOne({
      where: { id: userId, isActive: true },
    });
    if (!user) throw new UnauthorizedException('User not found');

    const tokens = await this._issueTokens(user);
    return tokens;
  }

  // ── Logout ───────────────────────────────────────────────────────────────
  async logout(userId: string) {
    // Delete all refresh tokens for this user
    const keys = await this.redis.keys(`refresh:${userId}:*`);
    if (keys.length) await this.redis.del(...keys);
    return { message: 'Logged out successfully' };
  }

  // ── Get Me ───────────────────────────────────────────────────────────────
  async getMe(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return this._sanitize(user);
  }

  // ── Update Profile ───────────────────────────────────────────────────────
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    Object.assign(user, dto);
    await this.userRepo.save(user);
    return this._sanitize(user);
  }

  // ── Change Password ──────────────────────────────────────────────────────
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      select: ['id', 'password'],
    });
    if (!user) throw new NotFoundException('User not found');

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    const valid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must differ from current password',
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    user.password = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepo.save(user);

    // Invalidate all existing refresh tokens (security measure)
    await this.logout(userId);

    return { message: 'Password changed successfully. Please log in again.' };
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  private async _issueTokens(user: User) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_SECRET'),
      expiresIn: '15m',
    });

    // Store refresh token in Redis
    const tokenId = uuid();
    const refreshToken = uuid(); // opaque token stored in Redis
    const redisKey = `refresh:${user.id}:${tokenId}`;
    await this.redis.setex(redisKey, REFRESH_TTL_SECONDS, refreshToken);

    return {
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 min in seconds
    };
  }

  private _sanitize(user: User) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...safe } = user as User & { password?: string };
    return safe;
  }
}
