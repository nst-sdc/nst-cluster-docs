# Node Inventory

## Overview

The cluster has eleven physical machines on the campus LAN (`192.168.136.0/20`). Ten are joined to Kubernetes; nst-n5 is not part of the cluster right now.

| Node | Role | IP Address | CPU | RAM | GPU | Status |
|---|---|---|---|---|---|---|
| nst-n1 | Control plane, jump host | 192.168.136.145 | 8 | 16 GB | — | Ready |
| nst-n2 | Worker | 192.168.136.146 | 4 | 8 GB | — | NotReady (unreachable) |
| nst-n3 | Worker | 192.168.136.147 | 4 | 8 GB | — | Ready |
| nst-n4 | Worker | 192.168.136.148 | 4 | 8 GB | — | Ready |
| nst-n5 | — | 192.168.136.149 | — | 8 GB | — | Unreachable, not in cluster |
| nst-n6 | GPU worker | 192.168.136.150 | 24 | 64 GB | NVIDIA RTX PRO 4000 Blackwell (24 GB) | Ready |
| nst-n7 | GPU worker | 192.168.136.151 | 24 | 64 GB | NVIDIA RTX PRO 4000 Blackwell (24 GB) | Ready |
| nst-n8 | Worker | 192.168.136.152 | 6 | 8 GB | — | Ready |
| nst-n9 | Worker | 192.168.136.153 | 6 | 8 GB | — | Ready |
| nst-n10 | Worker | 192.168.136.154 | 6 | 8 GB | — | Ready |
| nst-n11 | Worker | 192.168.136.155 | 6 | 8 GB | — | Ready |

nst-n8 to nst-n11 joined in November 2026.

## Software versions

All nodes run **Ubuntu 26.04.1 LTS** (kernel 7.0) and **K3s v1.36.5+k3s1** with containerd 2.3.4.

## GPUs

nst-n6 and nst-n7 each have one NVIDIA RTX PRO 4000 Blackwell. The NVIDIA GPU Operator (`gpu-operator-resources`) installs drivers and the device plugin, and [HAMi](https://github.com/Project-HAMi/HAMi) (`hami-system`) splits each card into up to 30 shareable `nvidia.com/gpu` slices.

nst-n6 carries the taint `nvidia.com/gpu`, so only pods that tolerate it get scheduled there. Request a GPU slice like this:

```yaml
resources:
  limits:
    nvidia.com/gpu: 1
```

## Node labels and taints

```bash
kubectl get nodes -L role,ai-role,nvidia.com/gpu.product
```

| Node | Label / taint | Purpose |
|---|---|---|
| nst-n1 | `role=control`, control-plane taint | Platform services only |
| nst-n2 to nst-n4 | `role=compute` | General workloads |
| nst-n6 | `ai-role=gpu-shared`, taint `nvidia.com/gpu` | Shared GPU workloads |
| nst-n7 | `nvidia.com/gpu.present=true`, no taint | GPU and general workloads |
| nst-n8 to nst-n11 | (no role label) | General workloads |

## Control plane vs workers

The **control plane** (nst-n1) runs the Kubernetes API server, scheduler, and controller manager. It also runs:
- `cloudflared` — the Cloudflare Tunnel daemon
- Rancher — cluster management UI
- cert-manager — TLS certificate automation
- Fleet — GitOps engine
- Traefik — ingress controller

The **workers** (nst-n2 to nst-n4 and nst-n6 to nst-n11) run user workloads: student apps, club apps, databases and GPU jobs. They do not have direct public access — all traffic reaches them through Traefik on nst-n1.

## Physical location

All machines are in the campus server room. They are powered on and connected to the campus LAN. If a node goes `NotReady`, the most common cause is that someone physically turned it off or it lost network connectivity. Check the physical machine before debugging Kubernetes.

## Checking node health

```bash
# See all nodes with their status, IPs, and OS info
kubectl get nodes -o wide

# Check resource usage per node
kubectl top nodes

# Run a command on all nodes
allnodes "hostname; uptime; free -h | head -2"
```
