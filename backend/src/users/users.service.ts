import { t } from "@food-swap/shared/i18n";
import { isReservedName } from "@food-swap/shared/reserved-names";
import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcrypt";
import { QueryFailedError, Repository } from "typeorm";

import { CreateUserDto } from "./dtos/createUser.dto.ts";
import { UpdateUserDto } from "./dtos/updateUser.dto.ts";
import { User } from "./entities/user.entity.ts";
import { Chat } from "../chats/entities/chat.entity.ts";
import { PlacesService } from "../places/places.service.ts";

const SALT_ROUNDS = 12;

@Injectable()
export class UsersService {
	constructor(
		@InjectRepository(User)
		private readonly users: Repository<User>,
		private readonly placesService: PlacesService,
	) {}

	async findById(id: string): Promise<User | null> {
		return this.users.findOne({
			where: { id },
		});
	}

	async findOne(id: string): Promise<User> {
		const user = await this.users.findOne({
			where: { id },
		});
		if (!user) {
			throw new NotFoundException(`User not found.`);
		}
		return user;
	}

	async findCurrent(id: string): Promise<User> {
		const user = await this.users.findOne({
			where: { id },
			relations: { place: true },
		});
		if (!user) {
			throw new NotFoundException(`User not found.`);
		}
		return user;
	}

	/** Finds a user regardless of case; there can only be one (unique index on `lower(username)`). */
	findByUsername(username: string): Promise<User | null> {
		return this.users
			.createQueryBuilder("user")
			.where("lower(user.username) = lower(:username)", { username })
			.getOne();
	}

	async createUser(userPayload: CreateUserDto): Promise<User> {
		const { name, username, password } = userPayload;
		// The same answer for taken and reserved names, so the reserved list can't be found out
		if (isReservedName(username) || (await this.findByUsername(username))) {
			throw new ConflictException(t("auth.username.unavailable"));
		}

		const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
		const user = this.users.create({
			username,
			passwordHash,
			name: name ?? null,
		});

		try {
			return await this.users.save(user);
		} catch (error) {
			// Two registrations with the same name at the same time: the unique index stops the second
			if (
				error instanceof QueryFailedError &&
				(error.driverError as { code?: string }).code === "23505"
			) {
				throw new ConflictException(t("auth.username.unavailable"));
			}
			throw error;
		}
	}

	async update(userId: string, userPayload: UpdateUserDto, currentUser: User) {
		const user = await this.users.findOne({
			where: { id: userId },
		});

		if (!user) {
			throw new NotFoundException(`User with ID ${userId} not found.`);
		}

		if (user.id !== currentUser.id) {
			throw new ForbiddenException(`You are not allowed to modify this profile.`);
		}

		if (
			userPayload.placeId &&
			!(await this.placesService.existsWithPostalCode(userPayload.placeId))
		) {
			throw new BadRequestException("Place does not exist or has no postal code.");
		}

		if (userPayload.name && isReservedName(userPayload.name)) {
			throw new BadRequestException(t("profile.name.unavailable"));
		}

		const { password, ...updates } = userPayload;

		Object.assign(user, updates);

		if (password) {
			user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
		}

		return this.users.save(user);
	}

	async remove(userId: string, currentUser: User) {
		const user = await this.users.findOne({
			where: { id: userId },
		});

		if (!user) {
			throw new NotFoundException(`User with ID ${userId} not found.`);
		}

		if (user.id !== currentUser.id) {
			throw new ForbiddenException(`You are not allowed to modify this profile.`);
		}

		const result = await this.users.manager.transaction(async (manager) => {
			const deleted = await manager.delete(User, userId);

			// The user's side of their chats is now NULL → delete chats nobody is left in
			await manager
				.createQueryBuilder()
				.delete()
				.from(Chat)
				.where('("ownerId" IS NULL OR "deletedByOwner")')
				.andWhere('("userId" IS NULL OR "deletedByUser")')
				.execute();

			return deleted;
		});

		if ((result.affected ?? 0) < 1) {
			throw new ConflictException(`User with ID ${userId} could not be deleted.`);
		}

		return result;
	}
}
