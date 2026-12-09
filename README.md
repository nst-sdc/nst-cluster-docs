# NST Cluster Docs

Source for [docs.nstsdc.org](https://docs.nstsdc.org), the documentation site for the Newton School of Technology compute cluster. Built with [VitePress](https://vitepress.dev).

> [!IMPORTANT]
> The cluster is being restructured on 12 and 13 December 2026. See **[RESTRUCTURE.md](RESTRUCTURE.md)** for the plan, the maintenance windows and the downtime plan.

## Local development

```bash
npm ci
npm run docs:dev     # live preview
npm run docs:build   # production build
```

## Deployment

docs.nstsdc.org runs as the `cluster-docs` deployment in the `apps` namespace (see `k8s/deploy.yaml`). It clones `main` and builds when the pod starts, so publish changes with:

```bash
kubectl -n apps rollout restart deploy/cluster-docs
```

`main` is also built to GitHub Pages by `.github/workflows/deploy.yml`.
