import {
  Administrator,
  AdministratorService,
  AuthenticationStrategy,
  Channel,
  ExternalAuthenticationService,
  Injector,
  Logger,
  Permission,
  RequestContext,
  Role,
  RoleService,
  TransactionalConnection,
  User,
} from '@vendure/core';
import { DocumentNode } from 'graphql';
import gql from 'graphql-tag';
import { KeycloakIdentity } from '../entities/keycloak-identity.entity';

export type KeycloakAuthData = {
  token: string;
};

export interface KeycloakUserInfo {
  sub: string;
  iss: string;
  email?: string;
  preferred_username?: string;
  given_name?: string;
  family_name?: string;
}

export interface KeycloakAuthStrategyOptions {
  issuer: string;
  realm: string;
}

/**
 * Vendure Admin API authentication strategy that delegates to Keycloak OIDC.
 *
 * On successful authentication:
 *  1. Validates the Keycloak access token via the userinfo endpoint
 *  2. Looks up an existing KeycloakIdentity mapped to this (issuer, subject)
 *  3. If found, returns the linked Administrator's User
 *  4. If not found, auto-provisions a new Administrator and links the KeycloakIdentity
 *
 * Per ADR-057 D3: Keycloak is identity-only, not subscription authority.
 * Email is treated as profile data; account linkage is by validated iss+sub only.
 *
 * Per INV-032: Keycloak authenticates the person; Vendure channel assignment
 * and PILOS tenant membership/roles determine what that person may do.
 */
export class KeycloakAuthenticationStrategy implements AuthenticationStrategy<KeycloakAuthData> {
  readonly name = 'keycloak';
  private externalAuthenticationService!: ExternalAuthenticationService;
  private roleService!: RoleService;
  private connection!: TransactionalConnection;
  private administratorService!: AdministratorService;
  private keycloakUserinfoUrl: string;

  constructor(private options: KeycloakAuthStrategyOptions) {
    this.keycloakUserinfoUrl = `${options.issuer}/realms/${options.realm}/protocol/openid-connect/userinfo`;
  }

  init(injector: Injector) {
    this.externalAuthenticationService = injector.get(ExternalAuthenticationService);
    this.roleService = injector.get(RoleService);
    this.connection = injector.get(TransactionalConnection);
    this.administratorService = injector.get(AdministratorService);
  }

  defineInputType(): DocumentNode {
    return gql`
      input KeycloakAuthInput {
        token: String!
      }
    `;
  }

  async authenticate(
    ctx: RequestContext,
    data: KeycloakAuthData,
  ): Promise<User | false | string> {
    const userInfo = await this.verifyToken(data.token);
    if (!userInfo) {
      return false;
    }

    const identityRepo = this.connection.getRepository(ctx, KeycloakIdentity);
    const existingIdentity = await identityRepo.findOne({
      where: { issuer: userInfo.iss, subject: userInfo.sub },
    });

    if (existingIdentity && existingIdentity.administratorId) {
      const user = await this.findUserByAdministratorId(
        ctx,
        existingIdentity.administratorId,
      );
      if (user) {
        return user;
      }
    }

    return this.provisionAdministrator(ctx, userInfo);
  }

  private async verifyToken(token: string): Promise<KeycloakUserInfo | null> {
    try {
      const response = await fetch(this.keycloakUserinfoUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        Logger.warn(
          `Keycloak userinfo request failed: HTTP ${response.status}`,
          'KeycloakAuthenticationStrategy',
        );
        return null;
      }
      const userInfo: KeycloakUserInfo = await response.json();
      if (!userInfo || !userInfo.sub) {
        Logger.warn(
          'Keycloak userinfo response missing sub claim',
          'KeycloakAuthenticationStrategy',
        );
        return null;
      }
      // OIDC Core §5.3.2: `iss` is required only when the UserInfo response is
      // signed. For an ordinary unsigned JSON response, `sub` is the mandatory
      // claim. When `iss` is present, validate it against the configured issuer;
      // when absent, the successful Bearer-token response is sufficient proof
      // of a valid access token.
      if (userInfo.iss && userInfo.iss !== this.options.issuer) {
        Logger.warn(
          `Keycloak issuer mismatch: expected ${this.options.issuer}, got ${userInfo.iss}`,
          'KeycloakAuthenticationStrategy',
        );
        return null;
      }
      return userInfo;
    } catch (err) {
      Logger.error(
        `Keycloak userinfo request error: ${err}`,
        'KeycloakAuthenticationStrategy',
      );
      return null;
    }
  }

  private async provisionAdministrator(
    ctx: RequestContext,
    userInfo: KeycloakUserInfo,
  ): Promise<User | false | string> {
    const role = await this.findOrCreateKeycloakUserRole(ctx);

    const user = await this.externalAuthenticationService.createAdministratorAndUser(
      ctx,
      {
        strategy: this.name,
        externalIdentifier: userInfo.sub,
        identifier: userInfo.preferred_username || userInfo.email || userInfo.sub,
        emailAddress: userInfo.email ?? undefined,
        firstName: userInfo.given_name,
        lastName: userInfo.family_name,
        roles: [role],
      },
    );

    Logger.info(
      `Auto-provisioned Administrator for Keycloak subject ${userInfo.sub}`,
      'KeycloakAuthenticationStrategy',
    );

    await this.linkKeycloakIdentity(ctx, userInfo.iss, userInfo.sub, user);

    return user;
  }

  private async findOrCreateKeycloakUserRole(ctx: RequestContext): Promise<Role> {
    const roles = await this.roleService.findAll(ctx);
    const existing = roles.items.find((r: Role) => r.code === 'keycloak-user');
    if (existing) {
      return existing;
    }
    return this.roleService.create(ctx, {
      code: 'keycloak-user',
      description: 'Role auto-assigned to users authenticating via Keycloak',
      permissions: [],
    });
  }

  private async linkKeycloakIdentity(
    ctx: RequestContext,
    issuer: string,
    subject: string,
    user: User,
  ): Promise<void> {
    const identityRepo = this.connection.getRepository(ctx, KeycloakIdentity);
    const administratorRepo = this.connection.getRepository(ctx, Administrator);

    const administrator = await administratorRepo.findOne({
      where: { user: { id: user.id } },
    });
    const administratorId = administrator?.id;
    if (!administratorId) {
      Logger.warn(
        `Keycloak user ${subject} has no administrator record; identity not linked`,
        'KeycloakAuthenticationStrategy',
      );
      return;
    }

    let identity = await identityRepo.findOne({
      where: { issuer, subject },
    });

    if (!identity) {
      // No pre-existing identity→channel mapping. The identity is created with
      // channelId = null; per ADR-057 / INV-032, an account without a valid
      // tenant mapping remains unassigned and cannot access tenant operations.
      identity = new KeycloakIdentity({
        issuer,
        subject,
        administratorId: String(administratorId),
        channelId: null,
      });
      await identityRepo.save(identity);
      Logger.info(
        `Linked KeycloakIdentity (issuer=${issuer}, subject=${subject}) to Administrator ${administratorId} (no tenant mapping)`,
        'KeycloakAuthenticationStrategy',
      );
    } else if (!identity.administratorId) {
      identity.administratorId = String(administratorId);
      await identityRepo.save(identity);
      // If the identity carries a trusted channelId mapping, assign the
      // newly provisioned administrator to that tenant channel so the
      // Keycloak login establishes the tenant membership required by ADR-057.
      if (identity.channelId && administrator) {
        await this.assignAdministratorToChannel(ctx, administrator, identity.channelId);
      }
    }
  }

  /**
   * Assigns the administrator to the channel mapped by an existing
   * KeycloakIdentity. Per INV-032, Keycloak authenticates the person; Vendure
   * channel assignment and PILOS tenant membership/roles determine what that
   * person may do. An account without a valid tenant mapping remains
   * unassigned and cannot access tenant operations.
   */
  private async assignAdministratorToChannel(
    ctx: RequestContext,
    administrator: Administrator,
    channelId: string,
  ): Promise<void> {
    const channelRepo = this.connection.getRepository(ctx, Channel);
    const channel = await channelRepo.findOne({ where: { id: channelId } });
    if (!channel) {
      Logger.warn(
        `Keycloak user mapped to unknown channel ${channelId}; not assigned to any tenant`,
        'KeycloakAuthenticationStrategy',
      );
      return;
    }

    const roleCode = `keycloak-user-${channelId}`;
    let role = await this.connection.getRepository(ctx, Role).findOne({
      where: { code: roleCode },
      relations: ['channels'],
    });

    if (!role) {
      role = await this.roleService.create(ctx, {
        code: roleCode,
        description: `Keycloak user role for channel ${channelId}`,
        permissions: [Permission.Authenticated],
      });
      const roleEntity = await this.connection.getRepository(ctx, Role).findOne({
        where: { id: role.id },
        relations: ['channels'],
      });
      if (roleEntity) {
        roleEntity.channels = [channel];
        await this.connection.getRepository(ctx, Role).save(roleEntity);
      }
    }

    const userRepo = this.connection.getRepository(ctx, User);
    const user = await userRepo.findOne({
      where: { id: administrator.user.id },
      relations: ['roles'],
    });
    if (user) {
      const hasRole = (user.roles ?? []).some((r: Role) => r.code === roleCode);
      if (!hasRole) {
        user.roles = [...(user.roles ?? []), role];
        await userRepo.save(user);
        Logger.info(
          `Assigned Keycloak user ${user.id} to channel ${channelId} via role ${roleCode}`,
          'KeycloakAuthenticationStrategy',
        );
      }
    }
  }

  private async findUserByAdministratorId(
    ctx: RequestContext,
    administratorId: string,
  ): Promise<User | null> {
    // Load the Administrator by its own ID, then return its linked User.
    // Administrator.id and User.id are different identifiers and must not be
    // compared directly (P1 defect: Administrator ID confused with User ID).
    const administrator = await this.connection.getRepository(ctx, Administrator).findOne({
      where: { id: administratorId },
      relations: ['user', 'user.roles', 'user.roles.channels'],
    });
    return administrator?.user ?? null;
  }
}