import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { getRepositories } from "@/server/data/repositoryStore";
import { getCoupleNames, getFamilyNames } from "@/app/content/couple";

// One read per request for both metadata and page; never send bank details
// from this server-only read to the home page client component.
const getWeddingNames = cache(async () => {
  await connection();
  try {
    const rows = await getRepositories().familyAccountRepository.list();
    return { couple: getCoupleNames(rows), family: getFamilyNames(rows) };
  } catch {
    return { couple: getCoupleNames([]), family: getFamilyNames([]) };
  }
});
export const getWeddingCouple = cache(async () => (await getWeddingNames()).couple);
export const getWeddingFamily = cache(async () => (await getWeddingNames()).family);
