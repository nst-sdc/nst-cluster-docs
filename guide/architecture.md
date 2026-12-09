# Architecture

## The big picture

```
Internet
   |
Cloudflare (DNS + Edge)
   |
Cloudflare Tunnel (encrypted)
   |
nst-n1 (cloudflared daemon)
   |
   ├── :22  → SSH
   ├── :80  → Traefik → Ingress rules → Services → Pods
   ├── :443 → Traefik → Rancher (TLS)
   |
   └── Minecraft (raw TCP) → ServiceLB :25565 on node IPs (LAN)
```

All public traffic enters through a single Cloudflare Tunnel running on `nst-n1`. This means the cluster needs no static public IP and no router port-forwarding. Cloudflare handles DNS, DDoS protection, and edge caching. The tunnel connects to `cloudflared` on nst-n1, which forwards traffic to the local Traefik ingress controller.

Traefik examines the `Host` header of each HTTP request and routes it to the correct Kubernetes service based on Ingress rules.

Cloudflare Tunnel does not carry arbitrary public TCP, so non-HTTP services (Minecraft, MongoDB, the registry) are exposed on node IPs through NodePort or ServiceLB and are reachable from the campus LAN only.

## Nodes

The cluster has eleven physical machines on the campus network: one control plane (nst-n1), eight CPU workers and two GPU workers (nst-n6, nst-n7). nst-n2 and nst-n5 are currently unreachable. See [Node Inventory](/guide/nodes) for the full table.

Total schedulable capacity is roughly 90 CPU cores and 190 GB of RAM across the ready nodes, plus two 24 GB NVIDIA RTX PRO 4000 Blackwell GPUs.

All nodes run Ubuntu 26.04.1 LTS with static IPs on the 192.168.136.0/20 subnet (gateway: 192.168.128.1).

## Kubernetes components

K3s is a lightweight, production-grade Kubernetes distribution. It bundles several components that would normally require separate installation:

| Component | What it does |
|---|---|
| K3s API server | The Kubernetes control plane (runs on nst-n1) |
| etcd (embedded) | Cluster state storage |
| Traefik | Ingress controller — routes external HTTP to internal services |
| CoreDNS | Internal DNS for service discovery |
| metrics-server | Collects resource usage data from nodes and pods |
| local-path-provisioner | Creates PersistentVolumes using local disk storage |
| Longhorn | Replicated block storage across nodes (default for most apps) |
| ServiceLB (svclb) | Emulates cloud LoadBalancer using DaemonSet pods on each node |

## How traffic flows

When someone visits `status.nstsdc.org`:

1. DNS resolves `whoami.nstsdc.org` to a Cloudflare CNAME (pointing to the tunnel)
2. Cloudflare forwards the request through the tunnel to `nst-n1`
3. `cloudflared` on nst-n1 passes it to Traefik
4. Traefik receives it, checks the `Host: status.nstsdc.org` header
5. Traefik finds a matching Ingress rule in the `gatus` namespace
6. The request is forwarded to the `gatus` Service
7. The Service routes to the `gatus` Pod
8. The Pod responds, and the response travels back the same path

This is the same pattern for every HTTP app on the cluster. The only things that change per app are the hostname, the Ingress rule, and the backing Service/Pod.

## Node roles

**Control plane (nst-n1):**
- Runs the Kubernetes API server, scheduler, and controller manager
- Hosts `cloudflared` (the only node with public tunnel access)
- Runs Rancher, cert-manager, Fleet, and other platform services
- Labeled `role=control`

**Workers (nst-n2 to nst-n4, nst-n7 to nst-n11):**
- Run student, club and platform workloads
- Older workers are labeled `role=compute`

**GPU worker (nst-n6, nst-n7):**
- One NVIDIA RTX PRO 4000 Blackwell each, shared through HAMi
- nst-n6 is tainted `nvidia.com/gpu` so only GPU workloads land there

## Domain and DNS

The cluster uses the domain `nstsdc.org`, managed through Cloudflare. All subdomains point to the Cloudflare Tunnel via CNAME records.

Current subdomain pattern:
- `*.nstsdc.org` — wildcard route to Traefik (HTTP apps)
- `nst-n1.nstsdc.org` — SSH access
- `rancher.nstsdc.org` — Rancher UI (HTTPS, special tunnel rule)

When you deploy an app and create an Ingress with host `myapp.nstsdc.org`, it automatically becomes publicly accessible — no DNS configuration needed, because the wildcard CNAME already covers it.
