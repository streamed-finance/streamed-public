import { createHash } from "node:crypto";

import { Connection, PublicKey } from "@solana/web3.js";

// Read-only check. A pass does not audit the program or prove rewards.

export const PUBLIC_MAINNET_RPC = "https://api.mainnet-beta.solana.com";
export const MAINNET_GENESIS = "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d";
export const UPGRADEABLE_LOADER = new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111");
export const PROGRAM_ID = new PublicKey("4697JPDRfKdrBTpwjNAJe8Gx5XR2Us6iLWfGei6y9RfH");
export const EXPECTED_PROGRAM_DATA = new PublicKey("E8hQddSnL9vHKXxE9QnZLv2g2448tRcjXXRApd7cJHwR");
export const EXPECTED_AUTHORITY = new PublicKey("CrwmKugavriroPSu71fckic6hSXeucSrZZ1bNeDR47vb");
export const ORIGINAL_SLOT = 466549640n;
export const ORIGINAL_ELF_LENGTH = 434312;
/** Release recorded in docs/deployments.md. A later upgrade changes all three. */
export const RELEASE_SLOT = 479629036n;
export const RELEASE_ELF_LENGTH = 606376;
export const RELEASE_ELF_SHA256 = "1dfcb105d8ed1c6da1205c5515adaa6f9d1c94a23d6abe7ab8e8dbbdb809162b";

export const ADDRESS_LOOKUP_TABLE_PROGRAM = new PublicKey("AddressLookupTab1e1111111111111111111111111");
/** Lookup tables are frozen, so these lists cannot change. Order is part of the check. */
export const HOLDBACK_SETUP_TABLE = {
  name: "holdback setup lookup table",
  address: new PublicKey("FcnqkqpxKq8AHjSRLwcDzvtLsHjhZWaSCqcz6YGeasXT"),
  addresses: [
    "11111111111111111111111111111111",
    "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
    "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
    "So11111111111111111111111111111111111111112",
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
    "4wTV1YmiEkRvAtNtsSGPtUrqRYQMe5SKy2uB4Jjaxnjf",
    "Ce6TQqeHC9p8KetsN6JsjHK7UTZk7nasjjnr7XxXp9F1",
    "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
    "ADyA8hdefvWN2dbGGWFotbzWxrAvLW83WG6QCVXvJKqw",
    "GS4CU59F31iL7aR2Q8zVS8DRrcRnXX1yjQ66TqNVQnaR",
    "pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ",
    "D6QxXDt6hhcCpto4HiZKkN2YQ2iZRF5R7S3caCHpUsML",
  ],
};
export const HOLDBACK_LOCK_TABLE = {
  name: "holdback lock lookup table",
  address: new PublicKey("HGchLHjMPxAFA2k2fL2X7y823T6WLykLL7UnU5T186de"),
  addresses: [
    "wdrwhnCv4pzW8beKsbPa4S2UDZrXenjg16KJdKSpb5u",
    "5SEpbdjFK5FxwTvfsGMXVQTD2v4M2c5tyRTxhdsPkgDw",
    "B743wFVk2pCYhV91cn287e1xY7f1vt4gdY48hhNiuQmT",
    "SysvarRent111111111111111111111111111111111",
    "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
    "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
    "11111111111111111111111111111111",
  ],
};
export const LOOKUP_TABLES = [HOLDBACK_SETUP_TABLE, HOLDBACK_LOCK_TABLE];

const PROGRAM_TAG = 2;
const PROGRAM_DATA_TAG = 3;
const ELF_MAGIC = [0x7f, 0x45, 0x4c, 0x46];

export class LayoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LayoutError";
  }
}

function viewOf(data: Uint8Array) {
  return new DataView(data.buffer, data.byteOffset, data.byteLength);
}

export function parseUpgradeableProgram(data: Uint8Array) {
  if (data.length < 36) throw new LayoutError("Program account is shorter than 36 bytes.");
  const tag = viewOf(data).getUint32(0, true);
  if (tag !== PROGRAM_TAG) throw new LayoutError(`Program account tag is ${tag}, not ${PROGRAM_TAG}.`);
  return { programData: new PublicKey(data.subarray(4, 36)) };
}

export type ProgramDataReading = {
  slot: bigint;
  authority: PublicKey | null;
  headerLength: number;
  elfLength: number;
  elfMagic: boolean;
};

/**
 * Upgradeable program-data layout, little-endian:
 * tag u32, slot u64, authority option u8, authority pubkey when the option is 1.
 * The ELF follows that prefix. A present authority makes the prefix 45 bytes.
 */
export function parseProgramData(data: Uint8Array): ProgramDataReading {
  if (data.length < 13) throw new LayoutError("Program-data account is shorter than 13 bytes.");
  const view = viewOf(data);
  const tag = view.getUint32(0, true);
  if (tag !== PROGRAM_DATA_TAG) {
    throw new LayoutError(`Program-data tag is ${tag}, not ${PROGRAM_DATA_TAG}.`);
  }
  const slot = view.getBigUint64(4, true);
  const option = data[12];
  if (option === 0) {
    const headerLength = 13;
    return {
      slot,
      authority: null,
      headerLength,
      elfLength: data.length - headerLength,
      elfMagic: hasElfMagic(data, headerLength),
    };
  }
  if (option !== 1) throw new LayoutError(`Authority option is ${option}.`);
  if (data.length < 45) throw new LayoutError("Authority pubkey is truncated.");
  const headerLength = 45;
  return {
    slot,
    authority: new PublicKey(data.subarray(13, 45)),
    headerLength,
    elfLength: data.length - headerLength,
    elfMagic: hasElfMagic(data, headerLength),
  };
}

function hasElfMagic(data: Uint8Array, offset: number) {
  return ELF_MAGIC.every((byte, index) => data[offset + index] === byte);
}

/**
 * SHA-256 of the first `elfLength` executable bytes. The loader zero-fills an account larger
 * than the executable, so the rest must be zero for the hash to describe everything deployed.
 */
export function executableSha256(data: Uint8Array, headerLength: number, elfLength: number) {
  if (data.length < headerLength + elfLength) return null;
  const rest = data.subarray(headerLength + elfLength);
  if (!rest.every((byte) => byte === 0)) return null;
  return createHash("sha256").update(data.subarray(headerLength, headerLength + elfLength)).digest("hex");
}

const LOOKUP_TABLE_TAG = 1;
const LOOKUP_TABLE_HEADER = 56;
const ACTIVE_SLOT = 0xffff_ffff_ffff_ffffn;

export type LookupTableReading = {
  deactivationSlot: bigint;
  authority: PublicKey | null;
  addresses: PublicKey[];
};

/**
 * Address lookup table layout, little-endian: tag u32, deactivation slot u64, last extended
 * slot u64, last extended start index u8, authority option u8, authority pubkey, padding.
 * Addresses follow the 56-byte header, 32 bytes each.
 */
export function parseLookupTable(data: Uint8Array): LookupTableReading {
  if (data.length < LOOKUP_TABLE_HEADER) throw new LayoutError("Lookup table is shorter than 56 bytes.");
  const view = viewOf(data);
  const tag = view.getUint32(0, true);
  if (tag !== LOOKUP_TABLE_TAG) throw new LayoutError(`Lookup table tag is ${tag}, not ${LOOKUP_TABLE_TAG}.`);
  if ((data.length - LOOKUP_TABLE_HEADER) % 32 !== 0) throw new LayoutError("Lookup table addresses are truncated.");
  const option = data[21];
  if (option > 1) throw new LayoutError(`Lookup table authority option is ${option}.`);
  const addresses: PublicKey[] = [];
  for (let offset = LOOKUP_TABLE_HEADER; offset < data.length; offset += 32) {
    addresses.push(new PublicKey(data.subarray(offset, offset + 32)));
  }
  return {
    deactivationSlot: view.getBigUint64(4, true),
    authority: option === 1 ? new PublicKey(data.subarray(22, 54)) : null,
    addresses,
  };
}

export type LookupTableSpec = { name: string; address: PublicKey; addresses: string[] };

export function derivedProgramDataAddress(programId: PublicKey) {
  return PublicKey.findProgramAddressSync([programId.toBuffer()], UPGRADEABLE_LOADER)[0];
}

export type Check = { name: string; ok: boolean; detail: string };
export type HistoricalNotice = { name: string; status: "match" | "review" | "unavailable"; detail: string };
export type AccountSnapshot = { executable: boolean; owner: PublicKey; data: Uint8Array } | null;

export type DeploymentAssessment = {
  verified: boolean;
  checks: Check[];
  historical: HistoricalNotice[];
};

const REVIEW_LABEL = "Change requiring review, not proof of compromise.";
const NOT_UNCHANGED = "A metadata match does not prove the program code is unchanged.";
const HASH_MATCH = "The deployed bytes are the recorded release. This does not prove how they behave.";

function historicalValue(
  name: string,
  current: bigint | number | string | null,
  recorded: bigint | number | string,
  label = "original",
  matchNote = NOT_UNCHANGED,
): HistoricalNotice {
  if (current === null) {
    return { name, status: "unavailable", detail: "current value was not read" };
  }
  const same = current === recorded;
  return {
    name,
    status: same ? "match" : "review",
    detail: `current ${current} ${label} ${recorded}. ${same ? matchNote : REVIEW_LABEL}`,
  };
}

function releaseNotices(reading: ProgramDataReading | null, data: Uint8Array | null): HistoricalNotice[] {
  const hash = reading && data ? executableSha256(data, reading.headerLength, RELEASE_ELF_LENGTH) : null;
  return [
    historicalValue("recorded release slot", reading?.slot ?? null, RELEASE_SLOT, "recorded"),
    historicalValue("recorded release elf length", reading?.elfLength ?? null, RELEASE_ELF_LENGTH, "recorded"),
    reading && data && hash === null
      ? {
          name: "recorded release elf sha-256",
          status: "review",
          detail: `the account does not hold a ${RELEASE_ELF_LENGTH}-byte executable followed only by zeros. ${REVIEW_LABEL}`,
        }
      : historicalValue("recorded release elf sha-256", hash, RELEASE_ELF_SHA256, "recorded", HASH_MATCH),
  ];
}

/** Frozen (no authority), active, owned by the lookup table program, and exactly the listed addresses in order. */
export function assessLookupTable(spec: LookupTableSpec, account: AccountSnapshot): Check[] {
  const name = spec.name;
  if (!account) return [{ name, ok: false, detail: `${spec.address.toBase58()} missing` }];
  if (!account.owner.equals(ADDRESS_LOOKUP_TABLE_PROGRAM)) {
    return [{ name: `${name} owner`, ok: false, detail: account.owner.toBase58() }];
  }
  let table: LookupTableReading;
  try {
    table = parseLookupTable(account.data);
  } catch (error) {
    return [{ name: `${name} layout`, ok: false, detail: error instanceof Error ? error.message : "invalid" }];
  }
  const actual = table.addresses.map((address) => address.toBase58());
  const firstDifference = spec.addresses.findIndex((address, index) => actual[index] !== address);
  return [
    { name: `${name} frozen`, ok: table.authority === null, detail: table.authority?.toBase58() ?? "no authority" },
    {
      name: `${name} active`,
      ok: table.deactivationSlot === ACTIVE_SLOT,
      detail: table.deactivationSlot === ACTIVE_SLOT ? "not deactivated" : `deactivated at slot ${table.deactivationSlot}`,
    },
    {
      name: `${name} addresses`,
      ok: actual.length === spec.addresses.length && firstDifference === -1,
      detail: actual.length !== spec.addresses.length
        ? `${actual.length} addresses, expected ${spec.addresses.length}`
        : firstDifference === -1
          ? `${actual.length} addresses in the documented order`
          : `entry ${firstDifference} is ${actual[firstDifference]}, expected ${spec.addresses[firstDifference]}`,
    },
  ];
}

/**
 * Current checks cover network, ownership, authority, loader metadata, and the
 * frozen lookup tables. Slot, ELF length, and the executable hash are compared
 * with the original deployment and the recorded release. A later upgrade can
 * change them without failing current verification.
 */
export function assessDeployment(input: {
  genesis: string;
  program: AccountSnapshot;
  programData: AccountSnapshot;
  lookupTables?: { spec: LookupTableSpec; account: AccountSnapshot }[];
}): DeploymentAssessment {
  const tableChecks = (input.lookupTables ?? []).flatMap(({ spec, account }) => assessLookupTable(spec, account));
  const checks: Check[] = [];
  checks.push({
    name: "mainnet genesis",
    ok: input.genesis === MAINNET_GENESIS,
    detail: input.genesis,
  });

  if (!input.program) {
    checks.push({ name: "program account", ok: false, detail: "missing" }, ...tableChecks);
    return {
      verified: false,
      checks,
      historical: [
        historicalValue("original deployment slot", null, ORIGINAL_SLOT),
        historicalValue("original elf length", null, ORIGINAL_ELF_LENGTH),
        ...releaseNotices(null, null),
      ],
    };
  }

  checks.push({
    name: "executable",
    ok: input.program.executable,
    detail: String(input.program.executable),
  });
  checks.push({
    name: "upgradeable loader",
    ok: input.program.owner.equals(UPGRADEABLE_LOADER),
    detail: input.program.owner.toBase58(),
  });

  let embedded: PublicKey | null = null;
  try {
    embedded = parseUpgradeableProgram(input.program.data).programData;
  } catch (error) {
    checks.push({
      name: "program account layout",
      ok: false,
      detail: error instanceof Error ? error.message : "invalid",
    });
  }

  if (embedded) {
    const derived = derivedProgramDataAddress(PROGRAM_ID);
    checks.push({
      name: "derived program data",
      ok: derived.equals(embedded),
      detail: `${derived.toBase58()} embedded ${embedded.toBase58()}`,
    });
    checks.push({
      name: "reported program data",
      ok: embedded.equals(EXPECTED_PROGRAM_DATA),
      detail: embedded.toBase58(),
    });
  }

  let reading: ProgramDataReading | null = null;
  if (!input.programData) {
    checks.push({ name: "program data account", ok: false, detail: "missing" });
  } else {
    checks.push({
      name: "program data owner",
      ok: input.programData.owner.equals(UPGRADEABLE_LOADER),
      detail: input.programData.owner.toBase58(),
    });
    try {
      reading = parseProgramData(input.programData.data);
    } catch (error) {
      checks.push({
        name: "program data layout",
        ok: false,
        detail: error instanceof Error ? error.message : "invalid",
      });
    }
  }

  if (reading) {
    checks.push({
      name: "elf header",
      ok: reading.elfMagic,
      detail: reading.elfMagic ? `header ${reading.headerLength}` : "missing",
    });
    checks.push({
      name: "upgrade authority",
      ok: reading.authority?.equals(EXPECTED_AUTHORITY) ?? false,
      detail: reading.authority?.toBase58() ?? "none",
    });
    checks.push({
      name: "account length",
      ok: input.programData !== null && input.programData.data.length === reading.headerLength + reading.elfLength,
      detail: `${input.programData?.data.length ?? 0} = ${reading.headerLength} header + ${reading.elfLength} elf`,
    });
  }

  checks.push(...tableChecks);
  return {
    verified: checks.every((check) => check.ok),
    checks,
    historical: [
      historicalValue("original deployment slot", reading?.slot ?? null, ORIGINAL_SLOT),
      historicalValue("original elf length", reading?.elfLength ?? null, ORIGINAL_ELF_LENGTH),
      ...releaseNotices(reading, input.programData?.data ?? null),
    ],
  };
}

export async function verifyDeployment(rpcUrl = PUBLIC_MAINNET_RPC) {
  const connection = new Connection(rpcUrl, "finalized");
  const genesis = await connection.getGenesisHash();
  const programInfo = await connection.getAccountInfo(PROGRAM_ID, "finalized");
  const program = programInfo
    ? { executable: programInfo.executable, owner: programInfo.owner, data: programInfo.data }
    : null;
  let programData: AccountSnapshot = null;
  if (program) {
    try {
      const embedded = parseUpgradeableProgram(program.data).programData;
      const programDataInfo = await connection.getAccountInfo(embedded, "finalized");
      programData = programDataInfo
        ? { executable: programDataInfo.executable, owner: programDataInfo.owner, data: programDataInfo.data }
        : null;
    } catch {
      programData = null;
    }
  }
  const tableInfos = await connection.getMultipleAccountsInfo(LOOKUP_TABLES.map((table) => table.address), "finalized");
  const lookupTables = LOOKUP_TABLES.map((spec, index) => {
    const info = tableInfos[index];
    return { spec, account: info ? { executable: info.executable, owner: info.owner, data: info.data } : null };
  });
  return assessDeployment({ genesis, program, programData, lookupTables });
}

function checkLine(check: Check) {
  return `${check.ok ? "PASS" : "FAIL"}  ${check.name}: ${check.detail}`;
}

function historicalLine(notice: HistoricalNotice) {
  const label = notice.status === "match" ? "MATCH" : notice.status === "review" ? "REVIEW" : "UNAVAILABLE";
  return `${label}  ${notice.name}: ${notice.detail}`;
}

async function main() {
  try {
    const result = await verifyDeployment();
    for (const check of result.checks) console.log(checkLine(check));
    for (const notice of result.historical) console.log(historicalLine(notice));
    console.log(result.verified ? "VERIFIED" : "UNVERIFIED");
    console.log(
      "Public account data only. A hash match shows the deployed bytes are the recorded release, not how they behave. The program source is not public. This is not a smart-contract audit and does not prove reward behaviour."
    );
    process.exitCode = result.verified ? 0 : 1;
  } catch (error) {
    const message = error instanceof Error ? error.message : "RPC read failed";
    console.log(`UNVERIFIED  ${message}`);
    process.exitCode = 1;
  }
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("verify-program.ts")) {
  void main();
}
