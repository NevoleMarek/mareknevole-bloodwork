import * as Alchemy from "alchemy";
import * as Cloudflare from "alchemy/Cloudflare";
import * as Effect from "effect/Effect";

export default Alchemy.Stack(
  "BloodworkStatic",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stack = yield* Alchemy.Stack;
    const isProduction = stack.stage === "prod";
    const site = yield* Cloudflare.Website.StaticSite("Website", {
      name: isProduction ? "bloodwork-static" : undefined,
      command: "bun run build",
      outdir: "out",
      domain: isProduction ? "bloodwork.mareknevole.com" : undefined,
      compatibility: {
        date: "2025-12-01",
      },
      dev: {
        command: "bun run dev",
        url: "http://127.0.0.1:3000",
      },
      assets: {
        htmlHandling: "drop-trailing-slash",
        notFoundHandling: "404-page",
      },
    });

    return { url: site.url };
  }),
);
