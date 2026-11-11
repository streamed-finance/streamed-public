import assert from "node:assert/strict";
import test from "node:test";
import { PublicKey } from "@solana/web3.js";

import {
  EXPECTED_AUTHORITY,
  EXPECTED_PROGRAM_DATA,
  LayoutError,
  MAINNET_GENESIS,
  ORIGINAL_ELF_LENGTH,
  ORIGINAL_SLOT,
  PROGRAM_ID,
  UPGRADEABLE_LOADER,
  assessDeployment,
  derivedProgramDataAddress,
  parseProgramData,
  parseUpgradeableProgram,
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

test("the wrong network fails even when the authority and slot match", () => {
  const result = assessDeployment({
    genesis: "wrong-network",
    program: snapshot(programAccount(EXPECTED_PROGRAM_DATA)),
    programData: snapshot(programDataAccount(ORIGINAL_SLOT, EXPECTED_AUTHORITY, 4), UPGRADEABLE_LOADER, false),
  });
  assert.equal(result.verified, false);
  assert.equal(result.checks.find((check) => check.name === "mainnet genesis")?.ok, false);
});
