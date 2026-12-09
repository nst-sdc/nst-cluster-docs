# Namespace Inventory

Every workload on the cluster lives in a namespace. This is the complete inventory of namespaces and what they contain.

## System namespaces

### kube-system

Core Kubernetes components installed by K3s.

| Pod | Purpose |
|---|---|
| traefik | Ingress controller — routes HTTP traffic |
| coredns | Cluster-internal DNS |
| metrics-server | Collects CPU/memory usage data |
| local-path-provisioner | Creates PersistentVolumes on local disk |
| svclb-traefik (one per node) | LoadBalancer emulation for Traefik |

```bash
kubectl -n kube-system get pods
```

### cert-manager

TLS certificate automation. Used by Rancher.

| Pod | Purpose |
|---|---|
| cert-manager | Core certificate controller |
| cert-manager-webhook | Validates certificate resources |
| cert-manager-cainjector | Injects CA bundles |

### cattle-system

Rancher server and supporting components.

| Pod | Purpose |
|---|---|
| rancher | Cluster management UI and API |
| rancher-webhook | Validates Rancher resources |
| system-upgrade-controller | Manages K3s upgrades |

### cattle-fleet-system

Fleet GitOps engine (deployed by Rancher).

| Pod | Purpose |
|---|---|
| fleet-controller | Watches Git repos and reconciles state |
| gitjob | Clones repositories |
| helmops | Processes Helm-based deployments |

### cattle-fleet-local-system

Fleet agent for the local cluster.

| Pod | Purpose |
|---|---|
| fleet-agent | Applies Fleet-managed resources to this cluster |

### cattle-capi-system

Cluster API controller (deployed by Rancher for multi-cluster management).

### cattle-turtles-system

Rancher Turtles, the CAPI integration layer.

### Other platform namespaces

| Namespace | Contents |
|---|---|
| `longhorn-system` | Longhorn replicated storage (default StorageClass `longhorn`; also `longhorn-3x`, `longhorn-r1-local`, `longhorn-encrypted`) |
| `gpu-operator-resources` | NVIDIA GPU Operator (drivers, device plugin, node feature discovery) |
| `hami-system` | HAMi GPU-sharing scheduler |
| `keda` | KEDA autoscaler and HTTP add-on (scale-to-zero) |
| `monitoring` | kube-prometheus-stack (Prometheus, Grafana, Alertmanager), Loki, Postgres exporter |
| `istio-system` | Istio control plane and east-west gateway |
| `agent-deployments` | NST deployment agent and the private registry (NodePort `30500`) |
| `gatus` | Status page |
| `cluster-watch` | Cluster overview dashboard |

## Application namespaces

Each row is a namespace with public apps. See the [Apps & Services Directory](/services/directory) for URLs and status.

| Namespace | Contents |
|---|---|
| `apps` | Shared namespace for apps deployed through NST Init (about 18 apps) |
| `forgejo` | Forgejo Git forge and its database |
| `zulip-demo` | Zulip (Helm) with PostgreSQL, RabbitMQ, Redis, Memcached |
| `n8n` | n8n with PostgreSQL |
| `overleaf` | Overleaf with MongoDB and Redis |
| `downloads` | nginx file mirror |
| `nst-ai` | Open WebUI, LiteLLM, vLLM, SearXNG (scaled to zero) |
| `nst-events` | Club events platform, OpenSource HQ, self-hosted GitHub runners |
| `opensource-tracker` | Open Source Tracker with Valkey |
| `oss-status` | OSS status board with MongoDB |
| `p2p` | P2P Prep (frontend, backend, transcription worker, SeaweedFS) |
| `cable-atlas`, `drugapp`, `demo`, `trace-routing` | Single-app namespaces |
| `nst-minepanel`, `prabhav-minecraft` | Minecraft panel and server |
| `mongodb-class` | 3-member MongoDB replica set for teaching (NodePort `32017`) |

## Per-user namespaces

| Pattern | Created by | Notes |
|---|---|---|
| `s-<username>` | Cluster admins, one per student/instructor | Label `nst.io/owner`, `student-quota` ResourceQuota (6 CPU / 12 GiB requests, 12 CPU / 24 GiB limits, 100 GiB storage), no NodePorts or LoadBalancers, baseline pod security |
| `stu-<username>` | UniCloud | Labelled `unicloud.nstsdc.org/managed=true` |
| `u-<id>` | Rancher | One per Rancher user |
| `c-*`, `p-*`, `local-p-*` | Rancher | Rancher cluster and project bookkeeping |
| `khushthecoder`, `yashsingh045`, `yashtesting` | Early student deployments | Created before the `s-` convention |

## Listing namespaces

```bash
# All namespaces
kubectl get ns

# Pods in a specific namespace
kubectl -n <namespace> get pods

# Everything in a namespace
kubectl -n <namespace> get all
```

## Creating a namespace

```bash
kubectl create namespace my-namespace
```

## Deleting a namespace

This deletes the namespace and everything inside it:

```bash
kubectl delete namespace my-namespace
```

Use with caution — there is no undo.
