# Backstage DevEx Kit

Use the integrated portal to explore a catalog entity, inspect its owning team, and navigate from a pipeline failure to a bot investigation.

## Run the portal

Start the backend and frontend from the repository root with Node 24 and Yarn 4.

```sh
python -m pip install mkdocs-techdocs-core==1.7.0
yarn install --immutable
yarn dev
```

Sign in as a guest. The catalog reads the entities in `dev/catalog/entities.yaml` and `catalog-info.yaml`. See [Developer journeys](developer-jobs.md) for a walkthrough of the service pages.

## Develop a plugin

Review the [plugin architecture](architecture/README.md) before adding dependencies. The [registry guide](registry.md) covers copying individual UI blocks into a consumer app.

See [Arquitetura do portal](architecture/portal.md) for the route and API comparison in Portuguese.
