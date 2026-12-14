import { defineConfig } from "cf/config";

export default defineConfig({
  accountId: "ea8a434c64a573741c282dfa386c8c1a",
  worker: {
    name: "elyra-club",
    compatibilityDate: "2026-12-14",
    domains: ["elyraclub.codes", "www.elyraclub.codes"],
    observability: {
      enabled: true
    }
  }
});
