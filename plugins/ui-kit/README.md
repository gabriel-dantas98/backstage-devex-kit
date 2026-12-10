# @devex-kit/backstage-plugin-ui-kit

UI kit for Backstage built on `@backstage/ui` (React Aria + `--bui-*` tokens, no Tailwind).

Blocks live in `src/blocks/*`. They are plain relative-import files so they can be shipped both as an npm package and as a shadcn-style registry (`/registry.json` at the repo root).

`BotAvatarArt` lives in `@devex-kit/backstage-plugin-ui-kit-react` (role `web-library`) so other frontend plugins can import it. This package re-exports it. Regenerate with `yarn avatars:generate`.

Dev app: `yarn start` at the repo root (frontend :3000; `yarn start-backend` provides guest auth on :7007).
