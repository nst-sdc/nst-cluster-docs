# Apps & Services

Everything with a public `*.nstsdc.org` hostname on the cluster, grouped by who runs it.

::: info Snapshot
Taken from `kubectl get ingress,deploy,sts -A` on **9 December 2026**. Apps change often, so check the live state with the commands at the bottom of this page.

**Status key:** 🟢 running · 🟡 deployed but not ready (crash-looping or waiting on storage) · ⚪ scaled to zero (parked, not serving) · 🔴 retired
:::

## Platform services

Shared services run by the cluster admins.

| Service | URL | Namespace | Status | What it is |
|---|---|---|---|---|
| Rancher | [rancher.nstsdc.org](https://rancher.nstsdc.org) | `cattle-system` | 🟢 | Cluster management UI |
| NST Init | [init.nstsdc.org](https://init.nstsdc.org) | `apps` | 🟢 | Self-service app deployment portal |
| Forgejo | [git.nstsdc.org](https://git.nstsdc.org) | `forgejo` | 🟢 | Self-hosted Git forge (Forgejo 15) |
| Zulip | [zulip-demo.nstsdc.org](https://zulip-demo.nstsdc.org) | `zulip-demo` | 🟢 | Team chat (Zulip 12.3, Helm chart) |
| n8n | [n8n.nstsdc.org](https://n8n.nstsdc.org) | `n8n` | 🟢 | Workflow automation |
| Downloads | [downloads.nstsdc.org](https://downloads.nstsdc.org) | `downloads` | 🟢 | Static file mirror (nginx, also NodePort `30080`) |
| Cluster Docs | [docs.nstsdc.org](https://docs.nstsdc.org) | `apps` | 🟢 | This site. Built from `main` when the pod starts (see `k8s/deploy.yaml`) |
| Overleaf | [overleaf.nstsdc.org](https://overleaf.nstsdc.org) | `overleaf` | 🟡 | Collaborative LaTeX editor |
| Open WebUI | [ai.nstsdc.org](https://ai.nstsdc.org) | `nst-ai` | ⚪ | On-prem AI chat (with LiteLLM, vLLM and SearXNG, all scaled to zero) |
| Minepanel | [minecraft.nstsdc.org](https://minecraft.nstsdc.org) | `nst-minepanel` | ⚪ | Minecraft server panel |
| Container registry | `nst-n1:30500` | `agent-deployments` | 🟢 | Private Docker registry (NodePort, LAN only) |

## Monitoring and status

| Service | URL | Namespace | Status | What it is |
|---|---|---|---|---|
| Gatus | [status.nstsdc.org](https://status.nstsdc.org) | `gatus` | 🟢 | Public uptime / status page |
| Cluster Watch | [cluster.nstsdc.org](https://cluster.nstsdc.org) | `cluster-watch` | 🟢 | Live cluster overview |
| Grafana | [monitoring.nstsdc.org](https://monitoring.nstsdc.org) | `monitoring` | 🟢 | Dashboards (kube-prometheus-stack) |
| Prometheus | [prometheus.nstsdc.org](https://prometheus.nstsdc.org) | `monitoring` | 🟡 | Metrics store |
| Alertmanager | [alertmanager.nstsdc.org](https://alertmanager.nstsdc.org) | `monitoring` | 🟢 | Alert routing |
| OSS Status | [oss.nstsdc.org](https://oss.nstsdc.org) | `oss-status` | 🟢 | Open-source contribution status board |

Loki (logs) and a Postgres exporter also run in `monitoring`, without public URLs.

## Club and event apps

| App | URL | Namespace | Status |
|---|---|---|---|
| NST Events | [events.nstsdc.org](https://events.nstsdc.org), [api.nst-events.nstsdc.org](https://api.nst-events.nstsdc.org) | `nst-events` | 🟢 |
| OpenSource HQ | [org.nstsdc.org](https://org.nstsdc.org) | `nst-events` | 🟢 |
| Films | [films.nstsdc.org](https://films.nstsdc.org) | `nst-events` | 🟢 |
| Hackday booth | [orgs.nstsdc.org](https://orgs.nstsdc.org) | `nst-events` | ⚪ |
| Open Source Tracker | [os.nstsdc.org](https://os.nstsdc.org) (old: oss-tracker.nstsdc.org) | `opensource-tracker` | 🟢 |
| P2P Prep | [p2p.nstsdc.org](https://p2p.nstsdc.org), p2p-files.nstsdc.org | `p2p` | 🟢 |
| Entrepreneurship Portal | [entrepreneurship-portal.nstsdc.org](https://entrepreneurship-portal.nstsdc.org) (staging: entrepreneurship-portal-staging) | `s-kanishk` | 🟢 |
| Cable Atlas | [cable-atlas.nstsdc.org](https://cable-atlas.nstsdc.org) | `cable-atlas` | 🟢 |
| Trace Routing | trace-api.nstsdc.org, trace-vm.nstsdc.org | `trace-routing` | 🟢 |

## Student apps

Students deploy apps either through NST Init (into the shared `apps` namespace) or into their own `s-<username>` namespace. Each `s-` namespace has a resource quota (6 CPU / 12 GiB requested, 100 GiB storage) and baseline pod security.

### Deployed through NST Init (`apps` namespace)

| App | URL | Status |
|---|---|---|
| Entrepreneurship Portal (Divya) | [entrepreneurship-portal-divya.nstsdc.org](https://entrepreneurship-portal-divya.nstsdc.org) | 🟢 |
| Noticeboard | [noticeboard-nst.nstsdc.org](https://noticeboard-nst.nstsdc.org) | 🟢 |
| Terminal Lab Arena | [terminal-lab-arena.nstsdc.org](https://terminal-lab-arena.nstsdc.org) | 🟢 |
| ER Validator | [er-validator.nstsdc.org](https://er-validator.nstsdc.org) | 🟢 |
| Prism | [prism.nstsdc.org](https://prism.nstsdc.org) | 🟢 |
| Entrepreneurship NST | [entrepreneurship-nst.nstsdc.org](https://entrepreneurship-nst.nstsdc.org) | 🟢 |
| Smart Route | [smartroute-anurag.nstsdc.org](https://smartroute-anurag.nstsdc.org), smartroute-control-anurag | 🟢 |
| Overdrive | [overdrive.nstsdc.org](https://overdrive.nstsdc.org) | 🟢 |
| ShopSmart server | [shopsmart-server.nstsdc.org](https://shopsmart-server.nstsdc.org) | 🟢 |
| AVA voice detection API | [ava-voice-detection-api.nstsdc.org](https://ava-voice-detection-api.nstsdc.org) | 🟢 |
| Storefront | [storefront.nstsdc.org](https://storefront.nstsdc.org) | 🟢 |
| Storefront API | storefront-api.nstsdc.org | 🟡 |
| Kortex | kortex.nstsdc.org | 🟡 |
| MCP Gateway | mcp-gateway.nstsdc.org | ⚪ |
| Scratch Portal / ScratchStorm | scratchportal.nstsdc.org, scratchstorm.nstsdc.org | ⚪ (ingress only) |

### In student namespaces

| App | URL | Namespace | Status |
|---|---|---|---|
| Kaizen | [kaizen.nstsdc.org](https://kaizen.nstsdc.org) | `s-codemaverick` | 🟡 (backend not ready) |
| Express RAG | [express-rag.nstsdc.org](https://express-rag.nstsdc.org) | `s-harsh` | 🟢 |
| LiveKit / Vexa / Grafana | livekit, vexa, grafana `.nstsdc.org` | `s-harsh` | 🟢 (Nango ⚪) |
| OpenTelemetry collector | otel.nstsdc.org | `s-harsh` | 🟢 |
| Typesense | typesense.nstsdc.org | `s-harsh` | 🟢 |
| Career Pyramids | career-pyramids.nstsdc.org | `s-prabhav` | ⚪ |
| Sentinal | sentinal.nstsdc.org | `s-prabhav` | 🟡 |
| Snake game | [snakegame-khushthecoder.nstsdc.org](https://snakegame-khushthecoder.nstsdc.org) | `khushthecoder` | 🟢 |
| Portfolio, notebook, voice assistant | my-portfolio1-, my-notebook-, voice-assistant-yashsingh045.nstsdc.org | `yashsingh045` | 🟢 |
| DrugApp | [drugapp.nstsdc.org](https://drugapp.nstsdc.org) | `drugapp` | 🟢 |
| Demo app | demo2.nstsdc.org | `demo` | 🟢 |

## Internal-only services

These have no public hostname. Reach them from nst-n1 or from inside the cluster.

| Service | Namespace | Access |
|---|---|---|
| MongoDB replica set (for classes) | `mongodb-class` | NodePort `32017` |
| Minecraft (Java) | `prabhav-minecraft` | LoadBalancer port `25565` on node IPs |
| Headlamp (Kubernetes UI) | `kube-system` | `kubectl port-forward` |
| Longhorn UI | `longhorn-system` | `kubectl port-forward` |
| HAMi GPU scheduler | `hami-system` | Shares GPUs on nst-n6 / nst-n7 |
| KEDA + HTTP add-on | `keda` | Scale-to-zero for HTTP apps |
| Sealed Secrets | `kube-system` | Encrypts secrets for Git |

## Retired

These are no longer running. Their old pages are in the [Archive](/archive/).

| Service | Old URL | Status | Notes |
|---|---|---|---|
| [JupyterHub](/archive/jupyterhub) | notebooks.nstsdc.org, lab.nstsdc.org | 🔴 | Removed; the `jupyterhub-ns` namespace is empty |
| [Student Sandbox](/archive/sandbox) | sandbox.nstsdc.org | 🔴 | No ingress or workload left on the cluster |
| [Minecraft via Playit.gg](/archive/minecraft-playit) | california-utter.gl.joinmc.link | 🔴 | Replaced by the server in `prabhav-minecraft` (LAN only) |
| whoami demo | whoami.nstsdc.org | 🔴 | Removed |

## Checking the live state

```bash
# Every public hostname
kubectl get ingress -A

# Everything that's deployed, and whether it's ready
kubectl get deploy,sts -A

# Things scaled to zero
kubectl get deploy -A | awk '$3 ~ /^0\//'
```
