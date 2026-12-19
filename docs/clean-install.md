# Install DevEx Kit in a new Backstage app

This walkthrough uses Backstage 1.57.0, Node 24.18 and the new frontend system. It tests the tarballs a consumer receives. The release workflow is manual. No registry publication or workspace symlinks are required.

## Reproduce the check

Run from the kit checkout with Yarn 4.18.1 and Chromium installed.

```sh
yarn install --immutable
yarn tsc
yarn build
node scripts/consumer/prepare.mjs
```

The script creates a unique temporary directory, runs `@backstage/create-app@0.9.4`, packs all eight workspaces and installs the tarballs using Yarn file resolutions in the new app. It generates the first lockfile, checks an immutable reinstall and typechecks the consumer. Only the temporary app gets these resolutions. The generated CLI range can select 0.36.8 with newer modules and fail during startup at `cmd.path.join`. The script pins CLI 0.37.0 and the Yarn module 0.1.5 used by this kit.

Run `yarn start` in the printed directory. Once the app and backend listen on localhost ports 3016 and 7016, run `node scripts/consumer/check.mjs` from the kit checkout. It signs in as Guest and visits Home, Catalog, Create, Docs, Pipelines, Theme and Platform Bots. It checks responsive navigation, the authenticated services API, the unsent investigation draft and packaged media. It intercepts only the scaffold's external joke service to verify that the widget loads on first expansion and survives closing and reopening the panel. Stop the temporary server before removing its directory.

## Apply the same wiring in your app

1. Add `@devex-kit/backstage-plugin-ui-kit`, `@devex-kit/backstage-plugin-theme-customizer` and `@devex-kit/backstage-plugin-platform-bots` to the app workspace. Add `@devex-kit/backstage-plugin-ui-kit-backend` and `@devex-kit/backstage-plugin-platform-bots-backend` to the backend. The common and React packages are transitive dependencies. Use the tarball installer in `scripts/consumer/prepare.mjs` until your registry contains a matching release.
2. Follow the tested example in `scripts/consumer/App.tsx.txt`. Replace the scaffold navigation module with `devexNavigation`. Keep `homeModule`, the original plugins, `app.packages: all` and existing route bindings. Register each overridden plugin once. The UI Kit route to Bots is optional. Preserve your own sign-in providers and policies.
3. Under `app.extensions` in `app-config.yaml`, set `path: /catalog` on the existing `page:catalog` config and `path: /` on `page:home`. Keep the widget configuration. Existing hosts can merge the individual overrides in `plugins/ui-kit/README.md` independently.
4. In `packages/backend/src/index.ts`, before `backend.start()`, add both backend features.

```ts
backend.add(import('@devex-kit/backstage-plugin-ui-kit-backend'));
backend.add(import('@devex-kit/backstage-plugin-platform-bots-backend'));
```

5. Reinstall dependencies, run the host typecheck and start the host. Check a component, its tabs and the Scaffolder wizard using your own identity. Test with permissions enabled before rollout.

The host owns catalog entities, Scaffolder templates, TechDocs publication, authentication and settings. This check keeps the scaffold's own data. It does not import the comparison page, development catalog or demo-only backends. Explore and Tech Radar require their community plugins and configuration. A guest without group membership has no My Group shortcut. The standalone Bots data and sample pipelines are demonstrations. Configure the appropriate providers for real data.

## Frontend example

The temporary app uses the following `packages/app/src/App.tsx`. Keep the original scaffold’s `modules/home` directory.

```tsx
import { homeModule } from './modules/home';
import bots from '@devex-kit/backstage-plugin-platform-bots';
import theme from '@devex-kit/backstage-plugin-theme-customizer';
import { createApp } from '@backstage/frontend-defaults';
import homePlugin from '@backstage/plugin-home/alpha';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import uiKitPlugin, {
  devexNavigation,
  devexPageFactories,
  devexEntityHeader,
} from '@devex-kit/backstage-plugin-ui-kit';

const home = homePlugin.withOverrides({
  extensions: [
    homePlugin
      .getExtension('page:home')
      .override({ factory: devexPageFactories.home }),
  ],
});
const catalog = catalogPlugin.withOverrides({
  extensions: [
    catalogPlugin
      .getExtension('page:catalog/entity')
      .override({ params: { noHeader: true } }),
    catalogPlugin
      .getExtension('page:catalog')
      .override({ factory: devexPageFactories.catalog }),
    catalogPlugin
      .getExtension('entity-content:catalog/overview')
      .override({ factory: devexPageFactories.overview }),
  ],
});

export default createApp({
  features: [
    uiKitPlugin,
    home,
    catalog,
    devexNavigation,
    devexEntityHeader,
    homeModule,
    bots,
    theme,
  ],
  bindRoutes({ bind }) {
    bind(uiKitPlugin.externalRoutes, { bots: bots.routes.root });
  },
});
```
