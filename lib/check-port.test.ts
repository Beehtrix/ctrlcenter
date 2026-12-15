import { describe, it, expect } from "vitest";
import { addressPort, checkPort } from "./check-port";

// One rule for the checker, Admin → Monitors and the status detail (#902).
describe("checkPort", () => {
  it("picks TCP's own, else the address's, else the scheme's", () => {
    expect(checkPort("tcp", 9000, addressPort("http://nas:81"))).toBe(9000);
    expect(checkPort("tcp", undefined, addressPort("http://nas:81"))).toBe(81);
    expect(checkPort("tcp", null, addressPort("https://nas"))).toBe(443);
    expect(checkPort("tcp", null, addressPort("http://nas"))).toBe(80);
  });
  it("never takes DNS's from the address, which is the web UI's", () => {
    expect(checkPort("dns", null, addressPort("http://pi.hole:8080"))).toBe(53);
    expect(checkPort("dns", 5353, addressPort("http://pi.hole:8080"))).toBe(5353);
  });
  it("picks TLS's own, else the address's, else 443", () => {
    expect(checkPort("tls", null, addressPort("https://nas"))).toBe(443);
    expect(checkPort("tls", null, addressPort("https://nas:8443"))).toBe(8443);
    expect(checkPort("tls", 5001, addressPort("https://nas:8443"))).toBe(5001);
  });
  it("has none for the kinds without a port of their own", () => {
    for (const type of ["http", "keyword", "json", "icmp", "push"] as const) expect(checkPort(type, 9000, addressPort("http://nas:81"))).toBeNull();
  });
});
