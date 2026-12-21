import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

// Bundle the real TS helpers so Node can execute them without another test dependency.
async function load(entry) {
  const { outputFiles } = await build({ entryPoints: [entry], bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
  return import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
}

const common = await load("src/validation/common.ts");
const application = await load("src/validation/application.ts");
const location = await load("src/components/location/reverse-geocode.ts");

test("missing, whitespace-only, mismatched and oversized credentials are rejected", () => {
  assert.ok(common.required("  ", "Name", 2, 100));
  assert.ok(common.emailError("abc@"));
  assert.ok(common.passwordError("short"));
  assert.ok(common.passwordError("é".repeat(37)));
  assert.ok(common.confirmPasswordError("", "abcdefgh"));
  assert.ok(common.confirmPasswordError("abcdefgh", "abcd1234"));
  assert.equal(common.confirmPasswordError("abcdefgh", "abcdefgh"), null);
});

test("optional phone and valid Pakistani or international numbers pass", () => {
  assert.equal(common.phoneError(""), null);
  assert.ok(common.phoneError("", true));
  assert.equal(common.phoneError("+92 300 1234567"), null);
  assert.equal(common.phoneError("+1 (415) 555-0123"), null);
  assert.ok(common.phoneError("hello"));
});

test("money and coordinates reject NaN, negative amounts and out-of-range values", () => {
  assert.ok(common.moneyError(NaN, true));
  assert.ok(common.moneyError(-100));
  assert.ok(common.moneyError(null, true));
  assert.equal(common.moneyError(null), null);
  assert.equal(common.moneyError(0, true), null);
  assert.ok(common.pointError(91, 73));
  assert.ok(common.pointError(33, NaN));
  assert.equal(common.pointError(33.6, 73.07), null);
  assert.ok(application.offeringError({ inspectionFee: 0, minPrice: 500, maxPrice: 200 }));
});

test("reverse geocoding builds an editable address and identifies a supported city", () => {
  const address = location.parseAddress({ features: [{ properties: { street: "Example Road", housenumber: "10", district: "G-9", city: "Islamabad", country: "Pakistan" } }] });
  assert.equal(address.address, "10 Example Road, G-9, Islamabad");
  assert.equal(address.city, "ISLAMABAD");
  assert.equal(location.parseAddress({ features: [{ properties: { name: "Example", city: "Rawalpindi" } }] }).city, "RAWALPINDI");
  assert.equal(location.parseAddress({ features: [{ properties: { city: "Lahore" } }] }).city, undefined);
  assert.throws(() => location.parseAddress({ features: [] }));
});
