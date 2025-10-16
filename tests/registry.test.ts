import { describe, it, expect, beforeEach } from "vitest";
import { stringAsciiCV, uintCV, buffCV } from "@stacks/transactions";

const ERR_UNAUTHORIZED = 100;
const ERR_SUPPLY_EXISTS = 101;
const ERR_SUPPLY_NOT_FOUND = 102;
const ERR_INVALID_SUPPLY_ID = 103;
const ERR_INVALID_DESCRIPTION = 104;
const ERR_INVALID_QUANTITY = 105;
const ERR_INVALID_EXPIRATION = 106;
const ERR_INVALID_HASH = 107;
const ERR_INVALID_STATUS = 108;
const ERR_INVALID_LOCATION = 109;
const ERR_INVALID_CATEGORY = 110;
const ERR_INVALID_BATCH_NUMBER = 111;
const ERR_INVALID_MANUFACTURER = 112;
const ERR_INVALID_UPDATE_PARAM = 113;
const ERR_MAX_SUPPLIES_EXCEEDED = 114;
const ERR_AUTHORITY_NOT_VERIFIED = 115;
const ERR_INVALID_MIN_QUANTITY = 116;
const ERR_INVALID_MAX_QUANTITY = 117;
const ERR_SUPPLY_EXPIRED = 118;
const ERR_INVALID_TIMESTAMP = 119;
const ERR_ROLE_NOT_SET = 120;

interface Supply {
  description: string;
  quantity: number;
  minQuantity: number;
  maxQuantity: number;
  expirationDate: number;
  supplier: string;
  authenticityHash: Buffer;
  createdAt: number;
  status: string;
  location: string;
  category: string;
  batchNumber: string;
  manufacturer: string;
}

interface SupplyUpdate {
  updateDescription: string;
  updateQuantity: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class RegistryContractMock {
  state: {
    nextSupplyId: number;
    maxSupplies: number;
    registrationFee: number;
    authorityContract: string | null;
    supplies: Map<string, Supply>;
    suppliesByHash: Map<string, string>;
    supplyUpdates: Map<string, SupplyUpdate>;
  } = {
    nextSupplyId: 0,
    maxSupplies: 10000,
    registrationFee: 500,
    authorityContract: null,
    supplies: new Map(),
    suppliesByHash: new Map(),
    supplyUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  authorities: Set<string> = new Set(["ST1TEST"]);
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextSupplyId: 0,
      maxSupplies: 10000,
      registrationFee: 500,
      authorityContract: null,
      supplies: new Map(),
      suppliesByHash: new Map(),
      supplyUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.authorities = new Set(["ST1TEST"]);
    this.stxTransfers = [];
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setRegistrationFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.registrationFee = newFee;
    return { ok: true, value: true };
  }

  setMaxSupplies(newMax: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    if (newMax <= 0) return { ok: false, value: false };
    this.state.maxSupplies = newMax;
    return { ok: true, value: true };
  }

  registerSupply(
    supplyId: string,
    description: string,
    quantity: number,
    minQuantity: number,
    maxQuantity: number,
    expirationDate: number,
    authenticityHash: Buffer,
    status: string,
    location: string,
    category: string,
    batchNumber: string,
    manufacturer: string
  ): Result<string> {
    if (this.state.nextSupplyId >= this.state.maxSupplies) return { ok: false, value: ERR_MAX_SUPPLIES_EXCEEDED.toString() };
    if (!supplyId || supplyId.length > 64) return { ok: false, value: ERR_INVALID_SUPPLY_ID.toString() };
    if (!description || description.length > 256) return { ok: false, value: ERR_INVALID_DESCRIPTION.toString() };
    if (quantity <= 0) return { ok: false, value: ERR_INVALID_QUANTITY.toString() };
    if (minQuantity < 0) return { ok: false, value: ERR_INVALID_MIN_QUANTITY.toString() };
    if (maxQuantity <= 0) return { ok: false, value: ERR_INVALID_MAX_QUANTITY.toString() };
    if (expirationDate <= this.blockHeight) return { ok: false, value: ERR_INVALID_EXPIRATION.toString() };
    if (authenticityHash.length !== 32) return { ok: false, value: ERR_INVALID_HASH.toString() };
    if (!["active", "inactive", "expired"].includes(status)) return { ok: false, value: ERR_INVALID_STATUS.toString() };
    if (!location || location.length > 128) return { ok: false, value: ERR_INVALID_LOCATION.toString() };
    if (!["vaccine", "PPE", "equipment", "medicine"].includes(category)) return { ok: false, value: ERR_INVALID_CATEGORY.toString() };
    if (!batchNumber || batchNumber.length > 64) return { ok: false, value: ERR_INVALID_BATCH_NUMBER.toString() };
    if (!manufacturer || manufacturer.length > 128) return { ok: false, value: ERR_INVALID_MANUFACTURER.toString() };
    if (!this.authorities.has(this.caller)) return { ok: false, value: ERR_UNAUTHORIZED.toString() };
    if (this.state.supplies.has(supplyId)) return { ok: false, value: ERR_SUPPLY_EXISTS.toString() };
    if (this.state.suppliesByHash.has(authenticityHash.toString('hex'))) return { ok: false, value: ERR_SUPPLY_EXISTS.toString() };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED.toString() };
    this.stxTransfers.push({ amount: this.state.registrationFee, from: this.caller, to: this.state.authorityContract });
    const supply: Supply = {
      description,
      quantity,
      minQuantity,
      maxQuantity,
      expirationDate,
      supplier: this.caller,
      authenticityHash,
      createdAt: this.blockHeight,
      status,
      location,
      category,
      batchNumber,
      manufacturer,
    };
    this.state.supplies.set(supplyId, supply);
    this.state.suppliesByHash.set(authenticityHash.toString('hex'), supplyId);
    this.state.nextSupplyId++;
    return { ok: true, value: supplyId };
  }

  getSupply(id: string): Supply | null {
    return this.state.supplies.get(id) || null;
  }

  updateSupply(id: string, updateDescription: string, updateQuantity: number, updateStatus: string): Result<boolean> {
    const supply = this.state.supplies.get(id);
    if (!supply) return { ok: false, value: false };
    if (supply.supplier !== this.caller) return { ok: false, value: false };
    if (!updateDescription || updateDescription.length > 256) return { ok: false, value: false };
    if (updateQuantity <= 0) return { ok: false, value: false };
    if (!["active", "inactive", "expired"].includes(updateStatus)) return { ok: false, value: false };
    if (this.blockHeight > supply.expirationDate) return { ok: false, value: false };
    const updated: Supply = {
      ...supply,
      description: updateDescription,
      quantity: updateQuantity,
      status: updateStatus,
      createdAt: this.blockHeight,
    };
    this.state.supplies.set(id, updated);
    this.state.supplyUpdates.set(id, {
      updateDescription,
      updateQuantity,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getSupplyCount(): Result<number> {
    return { ok: true, value: this.state.nextSupplyId };
  }

  checkSupplyExistence(id: string): Result<boolean> {
    return { ok: true, value: this.state.supplies.has(id) };
  }

  verifySupplyExpiration(id: string): Result<string> {
    const supply = this.state.supplies.get(id);
    if (!supply) return { ok: false, value: ERR_SUPPLY_NOT_FOUND.toString() };
    return { ok: true, value: this.blockHeight > supply.expirationDate ? "expired" : "valid" };
  }

  deactivateSupply(id: string): Result<boolean> {
    const supply = this.state.supplies.get(id);
    if (!supply) return { ok: false, value: false };
    if (supply.supplier !== this.caller) return { ok: false, value: false };
    const updated: Supply = { ...supply, status: "inactive" };
    this.state.supplies.set(id, updated);
    return { ok: true, value: true };
  }
}

describe("RegistryContract", () => {
  let contract: RegistryContractMock;

  beforeEach(() => {
    contract = new RegistryContractMock();
    contract.reset();
  });

  it("registers a supply successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    const result = contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe("SUPPLY1");
    const supply = contract.getSupply("SUPPLY1");
    expect(supply?.description).toBe("Vaccine Batch");
    expect(supply?.quantity).toBe(1000);
    expect(supply?.minQuantity).toBe(500);
    expect(supply?.maxQuantity).toBe(2000);
    expect(supply?.expirationDate).toBe(100000);
    expect(supply?.status).toBe("active");
    expect(supply?.location).toBe("Warehouse A");
    expect(supply?.category).toBe("vaccine");
    expect(supply?.batchNumber).toBe("BATCH001");
    expect(supply?.manufacturer).toBe("PharmaCo");
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects duplicate supply ids", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    const hash2 = Buffer.alloc(32, 1);
    const result = contract.registerSupply(
      "SUPPLY1",
      "Another Batch",
      2000,
      1000,
      3000,
      200000,
      hash2,
      "active",
      "Warehouse B",
      "PPE",
      "BATCH002",
      "MedCorp"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_SUPPLY_EXISTS.toString());
  });

  it("rejects non-authorized caller", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.caller = "ST2FAKE";
    contract.authorities = new Set();
    const hash = Buffer.alloc(32, 0);
    const result = contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_UNAUTHORIZED.toString());
  });

  it("rejects registration without authority contract", () => {
    const hash = Buffer.alloc(32, 0);
    const result = contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED.toString());
  });

  it("rejects invalid quantity", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    const result = contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      0,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_QUANTITY.toString());
  });

  it("rejects invalid category", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    const result = contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "invalid",
      "BATCH001",
      "PharmaCo"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_CATEGORY.toString());
  });

  it("updates a supply successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    const result = contract.updateSupply("SUPPLY1", "Updated Batch", 1500, "inactive");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const supply = contract.getSupply("SUPPLY1");
    expect(supply?.description).toBe("Updated Batch");
    expect(supply?.quantity).toBe(1500);
    expect(supply?.status).toBe("inactive");
    const update = contract.state.supplyUpdates.get("SUPPLY1");
    expect(update?.updateDescription).toBe("Updated Batch");
    expect(update?.updateQuantity).toBe(1500);
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for non-existent supply", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.updateSupply("NONEXISTENT", "Updated", 1500, "inactive");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-supplier", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    contract.caller = "ST3FAKE";
    const result = contract.updateSupply("SUPPLY1", "Updated", 1500, "inactive");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets registration fee successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.registrationFee).toBe(1000);
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    expect(contract.stxTransfers).toEqual([{ amount: 1000, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects registration fee change without authority", () => {
    const result = contract.setRegistrationFee(1000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct supply count", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash1 = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash1,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    const hash2 = Buffer.alloc(32, 1);
    contract.registerSupply(
      "SUPPLY2",
      "PPE Kit",
      500,
      200,
      1000,
      200000,
      hash2,
      "active",
      "Warehouse B",
      "PPE",
      "BATCH002",
      "MedCorp"
    );
    const result = contract.getSupplyCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks supply existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    const result = contract.checkSupplyExistence("SUPPLY1");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const result2 = contract.checkSupplyExistence("NONEXISTENT");
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("verifies supply expiration correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    contract.blockHeight = 50;
    const resultValid = contract.verifySupplyExpiration("SUPPLY1");
    expect(resultValid.ok).toBe(true);
    expect(resultValid.value).toBe("valid");
    contract.blockHeight = 150;
    const resultExpired = contract.verifySupplyExpiration("SUPPLY1");
    expect(resultExpired.ok).toBe(true);
    expect(resultExpired.value).toBe("expired");
  });

  it("deactivates supply successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    const result = contract.deactivateSupply("SUPPLY1");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const supply = contract.getSupply("SUPPLY1");
    expect(supply?.status).toBe("inactive");
  });

  it("rejects deactivation by non-supplier", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    contract.caller = "ST3FAKE";
    const result = contract.deactivateSupply("SUPPLY1");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects supply registration with empty id", () => {
    contract.setAuthorityContract("ST2TEST");
    const hash = Buffer.alloc(32, 0);
    const result = contract.registerSupply(
      "",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SUPPLY_ID.toString());
  });

  it("rejects supply registration with max supplies exceeded", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.state.maxSupplies = 1;
    const hash1 = Buffer.alloc(32, 0);
    contract.registerSupply(
      "SUPPLY1",
      "Vaccine Batch",
      1000,
      500,
      2000,
      100000,
      hash1,
      "active",
      "Warehouse A",
      "vaccine",
      "BATCH001",
      "PharmaCo"
    );
    const hash2 = Buffer.alloc(32, 1);
    const result = contract.registerSupply(
      "SUPPLY2",
      "PPE Kit",
      500,
      200,
      1000,
      200000,
      hash2,
      "active",
      "Warehouse B",
      "PPE",
      "BATCH002",
      "MedCorp"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_SUPPLIES_EXCEEDED.toString());
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects invalid authority contract", () => {
    const result = contract.setAuthorityContract("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });
});