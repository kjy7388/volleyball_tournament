import { describe, expect, it } from "vitest";
import { publicPageBeforeSend } from "./analytics";

const origin = "https://volleyball-tournament-omega.vercel.app";
describe("public Analytics filter", () => {
  for (const sport of ["volleyball", "dodgeball"])
    for (const suffix of ["", "/groups", "/bracket", "/schedule", "/teams"])
      it(`allows ${sport}${suffix} and removes query/hash`, () => {
        const url = `${origin}/${sport}${suffix}`;
        expect(publicPageBeforeSend({ type: "pageview", url: `${url}?email=private#secret` }))
          .toEqual({ type: "pageview", url });
      });
  it.each(["/admin", "/admin/", "/admin/volleyball", "/admin/volleyball/matches", "/admin/dodgeball/settings", "/admin/teams", "/", "/groups", "/volleyball/not-found", "/volleyball/teams/admin", "/administrator"])("excludes %s", (path) => {
    expect(publicPageBeforeSend({ type: "pageview", url: origin + path })).toBeNull();
  });
  it("uses pathname rather than arbitrary URL substrings", () => {
    expect(publicPageBeforeSend({ type: "pageview", url: `${origin}/volleyball?next=/admin` })?.url)
      .toBe(`${origin}/volleyball`);
  });
  it("allows trailing slash and rejects malformed/custom events", () => {
    expect(publicPageBeforeSend({ type: "pageview", url: `${origin}/dodgeball/` })).not.toBeNull();
    expect(publicPageBeforeSend({ type: "pageview", url: "invalid" })).toBeNull();
    expect(publicPageBeforeSend({ type: "event", url: `${origin}/volleyball` })).toBeNull();
  });
});
