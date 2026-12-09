# Services Overview

The cluster runs several platform services for students and faculty. Each service has its own namespace and is accessible via a `*.nstsdc.org` subdomain.

For the complete list of every app on the cluster, with URLs and live status, see the **[Apps & Services Directory](/services/directory)**.

## Platform services

| Service | URL | Purpose |
|---|---|---|
| Rancher | [rancher.nstsdc.org](https://rancher.nstsdc.org) | Cluster management dashboard |
| NST Init | [init.nstsdc.org](https://init.nstsdc.org) | Self-service app deployment portal |
| Forgejo | [git.nstsdc.org](https://git.nstsdc.org) | Self-hosted Git forge |
| Zulip | [zulip-demo.nstsdc.org](https://zulip-demo.nstsdc.org) | Team chat |
| n8n | [n8n.nstsdc.org](https://n8n.nstsdc.org) | Workflow automation |
| Downloads | [downloads.nstsdc.org](https://downloads.nstsdc.org) | File mirror |
| Status | [status.nstsdc.org](https://status.nstsdc.org) | Uptime status page |
| Grafana | [monitoring.nstsdc.org](https://monitoring.nstsdc.org) | Cluster dashboards |
| Overleaf | [overleaf.nstsdc.org](https://overleaf.nstsdc.org) | Collaborative LaTeX editor (currently not ready) |
| Open WebUI | [ai.nstsdc.org](https://ai.nstsdc.org) | On-prem AI chat (currently scaled to zero) |
| Container Registry | `nst-n1:30500` | Private Docker image registry |

## Student applications

Students deploy apps either through NST Init (into the shared `apps` namespace) or into their own `s-<username>` namespace with kubectl. Each `s-` namespace has a resource quota (6 CPU / 12 GiB requested, 100 GiB storage) and baseline pod security.

```bash
# See all ingress rules (i.e., all public URLs)
kubectl get ingress -A
```

## Retired services

JupyterHub and the Student Sandbox are no longer running. Their pages are kept for reference.
