import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import { PublicKey } from "@solana/web3.js";

import {
  ADDRESS_LOOKUP_TABLE_PROGRAM,
  EXPECTED_AUTHORITY,
  EXPECTED_PROGRAM_DATA,
  HOLDBACK_LOCK_TABLE,
  HOLDBACK_SETUP_TABLE,
  LayoutError,
  MAINNET_GENESIS,
  ORIGINAL_ELF_LENGTH,
  ORIGINAL_SLOT,
  PROGRAM_ID,
  RELEASE_ELF_LENGTH,
  RELEASE_ELF_SHA256,
  RELEASE_SLOT,
  UPGRADEABLE_LOADER,
  assessDeployment,
  assessLookupTable,
  derivedProgramDataAddress,
  executableSha256,
  parseLookupTable,
  parseProgramData,
  parseUpgradeableProgram,
  type LookupTableSpec,
} from "./verify-program.ts";

function programAccount(programData: PublicKey) {
  const data = new Uint8Array(36);
  data[0] = 2;
  data.set(programData.toBytes(), 4);
  return data;
}

function programDataAccount(slot: bigint, authority: PublicKey | null, elfLength: number) {
  const header = authority ? 45 : 13;
  const data = new Uint8Array(header + elfLength);
  const view = new DataView(data.buffer);
  view.setUint32(0, 3, true);
  view.setBigUint64(4, slot, true);
  if (authority) {
    data[12] = 1;
    data.set(authority.toBytes(), 13);
  }
  data.set([0x7f, 0x45, 0x4c, 0x46], header);
  return data;
}

test("a program account exposes the embedded program-data address", () => {
  const parsed = parseUpgradeableProgram(programAccount(EXPECTED_PROGRAM_DATA));
  assert.equal(parsed.programData.toBase58(), EXPECTED_PROGRAM_DATA.toBase58());
});

test("elf length excludes the 45-byte authority header", () => {
  const data = programDataAccount(466549640n, EXPECTED_AUTHORITY, 8);
  const reading = parseProgramData(data);
  assert.equal(reading.slot, 466549640n);
  assert.equal(reading.authority?.toBase58(), EXPECTED_AUTHORITY.toBase58());
  assert.equal(reading.headerLength, 45);
  assert.equal(reading.elfLength, 8);
  assert.equal(data.length, 53);
  assert.equal(reading.elfMagic, true);
});

test("a cleared authority uses a 13-byte header", () => {
  const reading = parseProgramData(programDataAccount(1n, null, 4));
  assert.equal(reading.authority, null);
  assert.equal(reading.headerLength, 13);
  assert.equal(reading.elfLength, 4);
});

test("a short or mistagged account is rejected", () => {
  assert.throws(() => parseUpgradeableProgram(new Uint8Array(8)), LayoutError);
  const data = programDataAccount(1n, EXPECTED_AUTHORITY, 4);
  data[0] = 1;
  assert.throws(() => parseProgramData(data), LayoutError);
});

test("the program-data address is the loader PDA for the program id", () => {
  const derived = derivedProgramDataAddress(PROGRAM_ID);
  assert.equal(derived.toBase58(), EXPECTED_PROGRAM_DATA.toBase58());
});

const OTHER_AUTHORITY = new PublicKey("11111111111111111111111111111111");

function snapshot(data: Uint8Array, owner = UPGRADEABLE_LOADER, executable = true) {
  return { executable, owner, data };
}

function currentReading(slot = ORIGINAL_SLOT, elfLength = ORIGINAL_ELF_LENGTH, authority: PublicKey | null = EXPECTED_AUTHORITY) {
  return assessDeployment({
    genesis: MAINNET_GENESIS,
    program: snapshot(programAccount(EXPECTED_PROGRAM_DATA)),
    programData: snapshot(programDataAccount(slot, authority, elfLength), UPGRADEABLE_LOADER, false),
  });
}

test("a changed slot stays verified and is marked for review", () => {
  const result = currentReading(ORIGINAL_SLOT + 1n, ORIGINAL_ELF_LENGTH);
  assert.equal(result.verified, true);
  const slot = result.historical.find((notice) => notice.name === "original deployment slot");
  assert.equal(slot?.status, "review");
  assert.match(slot?.detail ?? "", /not proof of compromise/);
  assert.equal(result.historical.find((notice) => notice.name === "original elf length")?.status, "match");
});

test("a changed elf length stays verified and is marked for review", () => {
  const result = currentReading(ORIGINAL_SLOT, ORIGINAL_ELF_LENGTH + 8);
  assert.equal(result.verified, true);
  const elf = result.historical.find((notice) => notice.name === "original elf length");
  assert.equal(elf?.status, "review");
  assert.match(elf?.detail ?? "", /not proof of compromise/);
  assert.equal(result.checks.every((check) => check.ok), true);
});

test("the wrong upgrade authority fails verification", () => {
  const result = currentReading(ORIGINAL_SLOT, ORIGINAL_ELF_LENGTH, OTHER_AUTHORITY);
  assert.equal(result.verified, false);
  const authority = result.checks.find((check) => check.name === "upgrade authority");
  assert.equal(authority?.ok, false);
  assert.equal(authority?.detail, OTHER_AUTHORITY.toBase58());
});

test("a missing program or program-data account fails verification", () => {
  const missingProgram = assessDeployment({
    genesis: MAINNET_GENESIS,
    program: null,
    programData: null,
  });
  assert.equal(missingProgram.verified, false);
  assert.equal(missingProgram.checks.find((check) => check.name === "program account")?.ok, false);

  const missingProgramData = assessDeployment({
    genesis: MAINNET_GENESIS,
    program: snapshot(programAccount(EXPECTED_PROGRAM_DATA)),
    programData: null,
  });
  assert.equal(missingProgramData.verified, false);
  assert.equal(missingProgramData.checks.find((check) => check.name === "program data account")?.ok, false);
});

test("an invalid program-data layout fails verification", () => {
  const result = assessDeployment({
    genesis: MAINNET_GENESIS,
    program: snapshot(programAccount(EXPECTED_PROGRAM_DATA)),
    programData: snapshot(new Uint8Array([9, 0, 0, 0]), UPGRADEABLE_LOADER, false),
  });
  assert.equal(result.verified, false);
  assert.equal(result.checks.find((check) => check.name === "program data layout")?.ok, false);
  assert.equal(result.historical.every((notice) => notice.status === "unavailable"), true);
});

test("the recorded release is the 1dfcb105 executable of 606,376 bytes at slot 479,629,036", () => {
  assert.equal(RELEASE_ELF_SHA256, "1dfcb105d8ed1c6da1205c5515adaa6f9d1c94a23d6abe7ab8e8dbbdb809162b");
  assert.equal(RELEASE_ELF_LENGTH, 606376);
  assert.equal(RELEASE_SLOT, 479629036n);
});

test("the executable hash covers the release length and requires zeros after it", () => {
  const data = programDataAccount(1n, EXPECTED_AUTHORITY, 12);
  data.set([1, 2, 3, 4], 45 + 4);
  const expected = createHash("sha256").update(data.subarray(45, 45 + 8)).digest("hex");
  assert.equal(executableSha256(data, 45, 8), expected);
  assert.equal(executableSha256(data, 45, 6), null, "a non-zero byte after the executable");
  assert.equal(executableSha256(data, 45, 13), null, "an account shorter than the executable");
});

test("a different executable at the release slot stays verified and is marked for review", () => {
  const result = currentReading(RELEASE_SLOT, RELEASE_ELF_LENGTH);
  assert.equal(result.verified, true);
  const notice = (name: string) => result.historical.find((entry) => entry.name === name);
  assert.equal(notice("recorded release slot")?.status, "match");
  assert.equal(notice("recorded release elf length")?.status, "match");
  assert.equal(notice("recorded release elf sha-256")?.status, "review");
  assert.match(notice("recorded release elf sha-256")?.detail ?? "", /not proof of compromise/);
  assert.equal(notice("original deployment slot")?.status, "review");
});

test("an executable shorter than the release cannot be hashed and is marked for review", () => {
  const result = currentReading(RELEASE_SLOT, 8);
  const hash = result.historical.find((entry) => entry.name === "recorded release elf sha-256");
  assert.equal(hash?.status, "review");
  assert.match(hash?.detail ?? "", /does not hold a 606376-byte executable/);
});

function lookupTableAccount(addresses: string[], options: { authority?: PublicKey; deactivationSlot?: bigint } = {}) {
  const data = new Uint8Array(56 + 32 * addresses.length);
  const view = new DataView(data.buffer);
  view.setUint32(0, 1, true);
  view.setBigUint64(4, options.deactivationSlot ?? 0xffff_ffff_ffff_ffffn, true);
  view.setBigUint64(12, 123n, true);
  if (options.authority) {
    data[21] = 1;
    data.set(options.authority.toBytes(), 22);
  }
  addresses.forEach((address, index) => data.set(new PublicKey(address).toBytes(), 56 + 32 * index));
  return { executable: false, owner: ADDRESS_LOOKUP_TABLE_PROGRAM, data };
}

test("the documented setup table holds 14 distinct addresses and the lock table 7", () => {
  assert.equal(HOLDBACK_SETUP_TABLE.addresses.length, 14);
  assert.equal(new Set(HOLDBACK_SETUP_TABLE.addresses).size, 14);
  assert.equal(HOLDBACK_SETUP_TABLE.address.toBase58(), "FcnqkqpxKq8AHjSRLwcDzvtLsHjhZWaSCqcz6YGeasXT");
  assert.equal(HOLDBACK_LOCK_TABLE.addresses.length, 7);
  assert.equal(new Set(HOLDBACK_LOCK_TABLE.addresses).size, 7);
  for (const address of [...HOLDBACK_SETUP_TABLE.addresses, ...HOLDBACK_LOCK_TABLE.addresses]) {
    assert.equal(new PublicKey(address).toBase58(), address);
  }
});

test("a lookup table parses its authority, deactivation slot, and addresses", () => {
  const frozen = parseLookupTable(lookupTableAccount(HOLDBACK_LOCK_TABLE.addresses).data);
  assert.equal(frozen.authority, null);
  assert.equal(frozen.deactivationSlot, 0xffff_ffff_ffff_ffffn);
  assert.deepEqual(frozen.addresses.map((address) => address.toBase58()), HOLDBACK_LOCK_TABLE.addresses);
  const open = parseLookupTable(lookupTableAccount([], { authority: EXPECTED_AUTHORITY }).data);
  assert.equal(open.authority?.toBase58(), EXPECTED_AUTHORITY.toBase58());
  assert.throws(() => parseLookupTable(new Uint8Array(40)), LayoutError);
  assert.throws(() => parseLookupTable(new Uint8Array(56 + 16)), LayoutError);
});

test("a frozen, active table with the documented addresses passes", () => {
  const checks = assessLookupTable(HOLDBACK_SETUP_TABLE, lookupTableAccount(HOLDBACK_SETUP_TABLE.addresses));
  assert.equal(checks.length, 3);
  assert.equal(checks.every((check) => check.ok), true);
  assert.match(checks[2].detail, /14 addresses in the documented order/);
});

test("a table with an authority, a deactivation, a reordered or extra entry, or another owner fails", () => {
  const spec: LookupTableSpec = HOLDBACK_SETUP_TABLE;
  const failed = (account: Parameters<typeof assessLookupTable>[1]) =>
    assessLookupTable(spec, account).filter((check) => !check.ok).map((check) => check.name);

  assert.deepEqual(failed(lookupTableAccount(spec.addresses, { authority: EXPECTED_AUTHORITY })), [`${spec.name} frozen`]);
  assert.deepEqual(failed(lookupTableAccount(spec.addresses, { deactivationSlot: 5n })), [`${spec.name} active`]);

  const swapped = [...spec.addresses];
  [swapped[6], swapped[9]] = [swapped[9], swapped[6]];
  const reordered = assessLookupTable(spec, lookupTableAccount(swapped));
  assert.match(reordered.find((check) => !check.ok)?.detail ?? "", /entry 6 is pAMMBay/);

  assert.deepEqual(failed(lookupTableAccount([...spec.addresses, EXPECTED_AUTHORITY.toBase58()])), [`${spec.name} addresses`]);
  assert.deepEqual(failed({ ...lookupTableAccount(spec.addresses), owner: UPGRADEABLE_LOADER }), [`${spec.name} owner`]);
  assert.deepEqual(failed(null), [spec.name]);
});

test("a failing lookup table fails verification", () => {
  const program = snapshot(programAccount(EXPECTED_PROGRAM_DATA));
  const programData = snapshot(programDataAccount(ORIGINAL_SLOT, EXPECTED_AUTHORITY, 4), UPGRADEABLE_LOADER, false);
  const passing = assessDeployment({
    genesis: MAINNET_GENESIS,
    program,
    programData,
    lookupTables: [{ spec: HOLDBACK_SETUP_TABLE, account: lookupTableAccount(HOLDBACK_SETUP_TABLE.addresses) }],
  });
  assert.equal(passing.verified, true);
  const failing = assessDeployment({
    genesis: MAINNET_GENESIS,
    program,
    programData,
    lookupTables: [{ spec: HOLDBACK_SETUP_TABLE, account: lookupTableAccount(HOLDBACK_SETUP_TABLE.addresses, { authority: EXPECTED_AUTHORITY }) }],
  });
  assert.equal(failing.verified, false);
});

test("the wrong network fails even when the authority and slot match", () => {
  const result = assessDeployment({
    genesis: "wrong-network",
    program: snapshot(programAccount(EXPECTED_PROGRAM_DATA)),
    programData: snapshot(programDataAccount(ORIGINAL_SLOT, EXPECTED_AUTHORITY, 4), UPGRADEABLE_LOADER, false),
  });
  assert.equal(result.verified, false);
  assert.equal(result.checks.find((check) => check.name === "mainnet genesis")?.ok, false);
});
