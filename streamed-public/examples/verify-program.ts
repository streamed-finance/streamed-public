import { Connection, PublicKey } from "@solana/web3.js";

// Read-only metadata check. A pass does not audit the program or prove rewards.

export const PUBLIC_MAINNET_RPC = "https://api.mainnet-beta.solana.com";
export const MAINNET_GENESIS = "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d";
export const UPGRADEABLE_LOADER = new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111");
export const PROGRAM_ID = new PublicKey("4697JPDRfKdrBTpwjNAJe8Gx5XR2Us6iLWfGei6y9RfH");
export const EXPECTED_PROGRAM_DATA = new PublicKey("E8hQddSnL9vHKXxE9QnZLv2g2448tRcjXXRApd7cJHwR");
export const EXPECTED_AUTHORITY = new PublicKey("CrwmKugavriroPSu71fckic6hSXeucSrZZ1bNeDR47vb");
export const ORIGINAL_SLOT = 466549640n;
export const ORIGINAL_ELF_LENGTH = 434312;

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

function historicalValue(name: string, current: bigint | number | null, original: bigint | number): HistoricalNotice {
  if (current === null) {
    return { name, status: "unavailable", detail: "current value was not read" };
  }
  const same = current === original;
  return {
    name,
    status: same ? "match" : "review",
    detail: same
      ? `current ${current} original ${original}. ${NOT_UNCHANGED}`
      : `current ${current} original ${original}. ${REVIEW_LABEL}`,
  };
}

/**
 * Current checks cover network, ownership, authority, and loader metadata.
 * Slot and ELF length are historical comparisons. A later upgrade can change
 * them without failing current verification.
 */
export function assessDeployment(input: {
  genesis: string;
  program: AccountSnapshot;
  programData: AccountSnapshot;
}): DeploymentAssessment {
  const checks: Check[] = [];
  checks.push({
    name: "mainnet genesis",
    ok: input.genesis === MAINNET_GENESIS,
    detail: input.genesis,
  });

  if (!input.program) {
    checks.push({ name: "program account", ok: false, detail: "missing" });
    return {
      verified: false,
      checks,
      historical: [
        historicalValue("original deployment slot", null, ORIGINAL_SLOT),
        historicalValue("original elf length", null, ORIGINAL_ELF_LENGTH),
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

  return {
    verified: checks.every((check) => check.ok),
    checks,
    historical: [
      historicalValue("original deployment slot", reading?.slot ?? null, ORIGINAL_SLOT),
      historicalValue("original elf length", reading?.elfLength ?? null, ORIGINAL_ELF_LENGTH),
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
  return assessDeployment({ genesis, program, programData });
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
      "Metadata only. A metadata match does not prove the program code is unchanged. This is not a smart-contract audit and does not prove reward behaviour."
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
