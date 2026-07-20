import { describe, expect, test } from "bun:test";
import { adminPageLabel, isAdminNavigationActive } from "./navigation-model";

describe("admin navigation matching", () => {
  test("keeps overview exact", () => {
    expect(isAdminNavigationActive("/admin", "/admin")).toBe(true);
    expect(isAdminNavigationActive("/admin/projects", "/admin")).toBe(false);
  });

  test("keeps Projects active for editors and the create route", () => {
    expect(isAdminNavigationActive("/admin/projects/abc", "/admin/projects")).toBe(true);
    expect(isAdminNavigationActive("/admin/projects/new", "/admin/projects")).toBe(true);
    expect(adminPageLabel("/admin/projects/abc")).toBe("Project editor");
    expect(adminPageLabel("/admin/projects/new")).toBe("New project");
  });

  test("does not match similarly prefixed routes", () => {
    expect(isAdminNavigationActive("/admin/projectsmanship", "/admin/projects")).toBe(false);
  });
});
