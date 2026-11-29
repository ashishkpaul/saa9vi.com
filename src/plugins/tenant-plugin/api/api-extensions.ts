import gql from 'graphql-tag';

const sharedTypeExtensions = gql`
    type TenantProfile implements Node {
        id: ID!
        createdAt: DateTime!
        updatedAt: DateTime!
        channelId: String!
        businessName: String!
        tagline: String
        logoAssetId: ID
        logoAsset: Asset
        timezone: String!
        contactEmail: String!
        customDomain: String
        onboardingComplete: Boolean!
    }

    type InstructorProfile implements Node {
        id: ID!
        createdAt: DateTime!
        updatedAt: DateTime!
        channelId: String!
        slug: String!
        fullName: String!
        bio: String
        photoAssetId: ID
        photoAsset: Asset
        customer: Customer
        createdBy: Customer
        credentials: String
        expertiseAreas: [String!]!
        displayOrder: Int!
        isActive: Boolean!
        isPublic: Boolean!
    }

    type InstructorProfileList implements PaginatedList {
        items: [InstructorProfile!]!
        totalItems: Int!
    }

    input InstructorProfileListOptions {
        skip: Int
        take: Int
    }

    type MediaResource implements Node {
        id: ID!
        createdAt: DateTime!
        updatedAt: DateTime!
        channelId: String!
        ownerType: String!
        ownerId: String!
        type: String!
        url: String!
        title: String!
        thumbnailAssetId: ID
        thumbnailAsset: Asset
        displayOrder: Int!
        isFeatured: Boolean!
        isActive: Boolean!
    }

    type MediaResourceList implements PaginatedList {
        items: [MediaResource!]!
        totalItems: Int!
    }

    input MediaResourceListOptions {
        skip: Int
        take: Int
        ownerType: String
        ownerId: String
    }
`;

export const adminApiExtensions = gql`
    ${sharedTypeExtensions}

    input CreateTenantProfileInput {
        channelId: String
        businessName: String!
        tagline: String
        logoAssetId: ID
        timezone: String
        contactEmail: String!
    }

    input UpdateTenantProfileInput {
        channelId: String!
        businessName: String
        tagline: String
        logoAssetId: ID
        timezone: String
        contactEmail: String
        customDomain: String
        onboardingComplete: Boolean
    }

    input CreateInstructorProfileInput {
        customerId: ID!
        slug: String!
        fullName: String!
        bio: String
        photoAssetId: ID
        credentials: String
        expertiseAreas: [String!]
        displayOrder: Int
        isActive: Boolean
        isPublic: Boolean
    }

    input UpdateInstructorProfileInput {
        id: ID!
        customerId: ID
        slug: String
        fullName: String
        bio: String
        photoAssetId: ID
        credentials: String
        expertiseAreas: [String!]
        displayOrder: Int
        isActive: Boolean
        isPublic: Boolean
    }

    input CreateMediaResourceInput {
        ownerType: String!
        ownerId: String!
        type: String!
        url: String!
        title: String!
        thumbnailAssetId: ID
        displayOrder: Int
        isFeatured: Boolean
        isActive: Boolean
    }

    input UpdateMediaResourceInput {
        id: ID!
        ownerType: String
        ownerId: String
        type: String
        url: String
        title: String
        thumbnailAssetId: ID
        displayOrder: Int
        isFeatured: Boolean
        isActive: Boolean
    }

    type TenantLearnerMembership implements Node {
        id: ID!
        createdAt: DateTime!
        updatedAt: DateTime!
        customerId: String!
        channelId: String!
        status: String!
        admissionType: String!
        lastActivityAt: DateTime
        invitedByUserId: String
        invitedAt: DateTime
        joinedAt: DateTime
    }

    type TenantLearnerMembershipList implements PaginatedList {
        items: [TenantLearnerMembership!]!
        totalItems: Int!
    }

    input TenantLearnersListOptions {
        skip: Int
        take: Int
    }

    type TenantLearnerMembershipLog implements Node {
        id: ID!
        createdAt: DateTime!
        updatedAt: DateTime!
        membershipId: ID!
        customerId: String!
        channelId: String!
        oldStatus: String
        newStatus: String!
        reason: String
        actorId: String
        transitionedAt: DateTime!
    }

    input AdmitTenantLearnerInput {
        customerId: ID!
        admissionType: String
        invitedByUserId: ID
    }

    input SuspendTenantLearnerInput {
        customerId: ID!
        reason: String!
    }

    input RevokeTenantLearnerInput {
        customerId: ID!
        reason: String
    }

    input ReadmitTenantLearnerInput {
        customerId: ID!
        reason: String
    }

    type ChannelRoleRepairResult {
        channelId: String!
        channelCode: String!
        channelToken: String!
        superAdminRoleAssigned: Boolean!
        customerRoleAssigned: Boolean!
        errors: [String!]!
    }

    """Tenant-level PILOS access entitlement projection (ADR-057 D4/D5).
    Consumed by PILOS to enforce tenant subscription + membership on the
    backend. PILOS checks both this tenant entitlement AND individual
    moderator membership before granting access."""
    type PiloslTenantEntitlement {
        """Vendure Channel ID — the stable external tenant reference."""
        tenantRef: String!
        """ACTIVE | SUSPENDED | EXPIRED | MISSING"""
        status: String!
        """Subscription plan slug (e.g. STARTER). Null when not entitled."""
        plan: String
        """Monotonically increasing version — PILOS rejects stale versions."""
        version: Int
        """Start of the effective billing period, from subscription.currentPeriodStart."""
        periodStart: DateTime
        """Entitlement expiry. For past_due-inside-grace this is the grace deadline; never null for ACTIVE."""
        validUntil: DateTime
    }

    extend type Query {
        tenantProfile(channelId: String): TenantProfile
        instructorProfiles(options: InstructorProfileListOptions): InstructorProfileList!
        instructorProfile(id: ID!): InstructorProfile
        mediaResources(options: MediaResourceListOptions): MediaResourceList!
        mediaResource(id: ID!): MediaResource
        tenantLearners(options: TenantLearnersListOptions): TenantLearnerMembershipList!
        tenantLearnerMembershipLogs(customerId: ID!): [TenantLearnerMembershipLog!]!
        checkChannelRoleAssignments(channelId: ID!): ChannelRoleRepairResult!
        """ADR-057 §D5 — tenant-level PILOS entitlement projection. SuperAdmin only."""
        tenantPiloslEntitlement(channelId: String!): PiloslTenantEntitlement!
    }

    extend type Mutation {
        createTenantProfile(input: CreateTenantProfileInput!): TenantProfile!
        updateTenantProfile(input: UpdateTenantProfileInput!): TenantProfile!
        createInstructorProfile(input: CreateInstructorProfileInput!): InstructorProfile!
        updateInstructorProfile(input: UpdateInstructorProfileInput!): InstructorProfile!
        deleteInstructorProfile(id: ID!): Boolean!
        createMediaResource(input: CreateMediaResourceInput!): MediaResource!
        updateMediaResource(input: UpdateMediaResourceInput!): MediaResource!
        deleteMediaResource(id: ID!): Boolean!
        admitTenantLearner(input: AdmitTenantLearnerInput!): TenantLearnerMembership!
        activateTenantLearner(customerId: ID!): TenantLearnerMembership!
        suspendTenantLearner(input: SuspendTenantLearnerInput!): TenantLearnerMembership!
        revokeTenantLearner(input: RevokeTenantLearnerInput!): TenantLearnerMembership!
        readmitTenantLearner(input: ReadmitTenantLearnerInput!): TenantLearnerMembership!
        repairChannelRoleAssignments(channelId: ID!): ChannelRoleRepairResult!
    }
`;

export const shopApiExtensions = gql`
    ${sharedTypeExtensions}

    input RegisterTenantInput {
        businessName: String!
        firstName: String!
        lastName: String!
        emailAddress: String!
        password: String!
        contactEmail: String
        timezone: String
    }

    type RegisterTenantResult {
        channelId: ID!
        channelToken: String!
        administratorId: ID!
    }

    type VerifyTenantAdminResult {
        success: Boolean!
        message: String
        channelToken: String
    }

    extend type Query {
        instructorProfile(slug: String!): InstructorProfile
        instructorProfiles(options: InstructorProfileListOptions): InstructorProfileList!
        tenantProfile: TenantProfile
        mediaResources(ownerType: String!, ownerId: String!): [MediaResource!]!
    }

    extend type Mutation {
        registerNewTenant(input: RegisterTenantInput!): RegisterTenantResult!
        verifyTenantAdmin(token: String!): VerifyTenantAdminResult!
    }
`;

export const themeShopExtensions = gql`
  """
  The active theme for the current tenant channel.
  All fields are nullable — the storefront falls back to the platform default
  when a field is null or when no active theme exists.
  """
  type TenantTheme {
    id: ID!
    channelId: ID!
    version: Int!
    status: String!
    primaryColor: String
    secondaryColor: String
    accentColor: String
    backgroundColor: String
    textColor: String
    fontFamily: String
    logoAssetId: ID
    displayName: String
  }

  extend type Query {
    """
    Returns the active theme for the current tenant channel, or null if
    the channel uses the Saa9vi platform default theme.
    """
    myTenantTheme: TenantTheme
  }
`;

export const themeAdminExtensions = gql`
  type TenantTheme {
    id: ID!
    channelId: ID!
    version: Int!
    status: String!
    primaryColor: String
    secondaryColor: String
    accentColor: String
    backgroundColor: String
    textColor: String
    fontFamily: String
    logoAssetId: ID
    displayName: String
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type TenantThemeList {
    items: [TenantTheme!]!
    totalItems: Int!
  }

  input TenantThemeInput {
    primaryColor: String
    secondaryColor: String
    accentColor: String
    backgroundColor: String
    textColor: String
    """
    Font family key from the curated set: inter, roboto, open-sans, lato,
    poppins, nunito, source-sans-pro, system.
    """
    fontFamily: String
    logoAssetId: ID
    displayName: String
  }

  extend type Query {
    """
    List all themes (draft/active/archived) for the current channel.
    """
    tenantThemes: TenantThemeList!
    """
    Get a specific theme by ID (must belong to the current channel).
    """
    tenantTheme(id: ID!): TenantTheme
  }

  extend type Mutation {
    """
    Create a new DRAFT theme for the current channel.
    """
    createTenantTheme(input: TenantThemeInput!): TenantTheme!
    """
    Update an existing DRAFT or ACTIVE theme.
    """
    updateTenantTheme(id: ID!, input: TenantThemeInput!): TenantTheme!
    """
    Publish a DRAFT theme, making it ACTIVE. Archives the previous active theme.
    """
    publishTenantTheme(id: ID!): TenantTheme!
    """
    Roll back to a previously archived theme.
    """
    rollbackTenantTheme(id: ID!): TenantTheme!
    """
    Reset to the platform default theme (archives the active theme).
    """
    resetTenantTheme: Boolean!
  }
`;
