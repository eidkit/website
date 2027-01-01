/**
 * Site-wide feature flags. Single source of truth: imported by
 * docusaurus.config.ts, sidebars.ts, pages, components and MDX content.
 */

/**
 * EidKit SSO availability. While false, SSO is hidden from navigation, and
 * /sso and /pricing show a short notice instead of their normal content.
 * Set to true to restore everything.
 */
export const SSO_ENABLED: boolean = false;
