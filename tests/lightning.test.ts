import assert from "node:assert/strict";
import { test } from "node:test";
import { invoiceSats, isFreeTransfer, isInvoice, shortAddress, wasRefunded } from "../src/features/wallet/lightning.ts";

const data = "q".repeat(180);
const invoice = (amount: string) => `lnbc${amount}1${data}`;

test("an invoice's amount is read in satoshis", () => {
  assert.equal(invoiceSats(invoice("80u")), "8000");
  assert.equal(invoiceSats(invoice("80000n")), "8000");
  assert.equal(invoiceSats(invoice("80000000p")), "8000");
  assert.equal(invoiceSats(invoice("1m")), "100000");
  assert.equal(invoiceSats(invoice("1")), "100000000");
  assert.equal(invoiceSats(invoice("11")), "1100000000");
  assert.equal(invoiceSats(` LIGHTNING:${invoice("80u").toUpperCase()} `), "8000");
});

test("no amount is made up", () => {
  assert.equal(invoiceSats(invoice("")), null);
  assert.equal(invoiceSats(invoice("15n")), null); // 1.5 satoshis
  assert.equal(invoiceSats(invoice("5p")), null);
  for (const other of ["", "ann@example.com", "lnbc", "lnbc80u1short", invoice("080u"), `lntb80u1${data}`, "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4"]) {
    assert.equal(invoiceSats(other), null);
    assert.equal(isInvoice(other), false);
  }
  assert.equal(isInvoice(invoice("")), true);
});

test("only invoices are shortened", () => {
  assert.equal(shortAddress("ann@example.com"), "ann@example.com");
  assert.equal(shortAddress(invoice("80u")).length, 37);
});

test("free means Lightning without a network fee", () => {
  assert.equal(isFreeTransfer({ currency: "LNBTC", gasFee: "0" }), true);
  assert.equal(isFreeTransfer({ currency: "LNBTC", gasFee: "120" }), false);
  assert.equal(isFreeTransfer({ currency: "BAN", gasFee: "0" }), false);
});

test("a refund is only claimed when there was one", () => {
  assert.equal(wasRefunded("It couldn't be sent. The full amount, fees included, is back in your balance."), true);
  assert.equal(wasRefunded("execution reverted"), false);
  assert.equal(wasRefunded(null), false);
});
