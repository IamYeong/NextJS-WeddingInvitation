import { correctedFamilyAccountName } from "@/server/domain/family-accounts/entity/FamilyAccount";
import type { FamilyAccount } from "@/server/domain/family-accounts/entity/FamilyAccount";

export type PersonName = { fullName: string; familyName: string; givenName: string };
export type FamilyNames = { groomParents: string[]; brideParents: string[] };
export type CoupleNames = { groom: PersonName; bride: PersonName };

export function getCoupleNames(rows: readonly Pick<FamilyAccount, "role" | "name">[]): CoupleNames {
  const person = (role: "groom" | "bride"): PersonName => {
    const sourceName = rows.find(row => row.role === role)?.name.trim() ?? "";
    const fullName = correctedFamilyAccountName(role, sourceName);
    if (!fullName) {
      const givenName = role === "groom" ? "진영" : "지수";
      return { fullName: givenName, familyName: "", givenName };
    }
    const [familyName = "", ...given] = Array.from(fullName);
    return { fullName, familyName, givenName: given.join("") || fullName };
  };
  return { groom: person("groom"), bride: person("bride") };
}

export function formatCoupleNames(couple: CoupleNames, form: "fullName" | "givenName") {
  return `${couple.groom[form] || "신랑"} & ${couple.bride[form] || "신부"}`;
}

export function getFamilyNames(rows: readonly Pick<FamilyAccount, "role" | "name">[]): FamilyNames {
  const names = (roles: FamilyAccount["role"][]) => roles.flatMap(role => {
    const name = rows.find(row => row.role === role)?.name.trim();
    return name ? [name] : [];
  });
  return { groomParents: names(["groomFather", "groomMother"]), brideParents: names(["brideFather", "brideMother"]) };
}
