import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a controller or route as public — exempt from the global JwtAuthGuard.
 * Use on auth/registration endpoints, the refresh/logout cookie endpoints,
 * and genuinely public surfaces (landing, blog, inbound webhooks).
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
