import "server-only";
import { POLICY_DOCS } from "@/lib/onboarding/config";

export interface RequiredPolicy {
  policy_type: string;
  policy_version: string;
}

/**
 * The policies (and versions) a user must have accepted. Versions come from
 * env vars so they are always the real published versions, never invented.
 */
export function getRequiredPolicies(): RequiredPolicy[] {
  return POLICY_DOCS.map((p) => {
    const version = process.env[p.versionEnv]?.trim();
    if (!version) {
      throw new Error(`${p.versionEnv} is not set (published ${p.label} version).`);
    }
    return { policy_type: p.type, policy_version: version };
  });
}
